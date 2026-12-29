import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase, isValidUsername, verifyPassword } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DEFAULT_DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const DIST_DIR = path.resolve(process.env.DIST_DIR || path.join(__dirname, '..', 'dist'));
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60; // 1 year

const AUTH_COOKIE = 'scoreblock_auth';
const GUEST_COOKIE = 'scoreblock_guest';
const SHARE_CODE_RE = /^[A-Z2-9]{6}$/;
const SHARE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isHttpsRequest(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return proto === 'https' || process.env.NODE_ENV === 'production';
}

function formatCookie(name, value, req, { maxAge = COOKIE_MAX_AGE, httpOnly = true } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=/`, `Max-Age=${maxAge}`, 'SameSite=Lax'];
  if (httpOnly) parts.push('HttpOnly');
  if (isHttpsRequest(req)) parts.push('Secure');
  return parts.join('; ');
}

function generateShareCode() {
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += SHARE_ALPHABET[bytes[i] % SHARE_ALPHABET.length];
  }
  return code;
}

function sanitizeSettings(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const allowedThemes = new Set(['system', 'light', 'dark']);
  const allowedDesigns = new Set(['tabletop', 'studio', 'arcade']);
  const allowedKeypads = new Set(['auto', 'always', 'system']);
  const out = {};
  if (allowedThemes.has(raw.theme)) out.theme = raw.theme;
  if (allowedDesigns.has(raw.designStyle)) out.designStyle = raw.designStyle;
  if (typeof raw.wakeLockEnabled === 'boolean') out.wakeLockEnabled = raw.wakeLockEnabled;
  if (allowedKeypads.has(raw.keypadMode)) out.keypadMode = raw.keypadMode;
  return Object.keys(out).length > 0 ? out : null;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
}

function sendJson(res, status, payload, extraHeaders = {}) {
  setSecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function createServer(options = {}) {
  const dataDir = path.resolve(options.dataDir || process.env.DATA_DIR || DEFAULT_DATA_DIR);
  const distDir = path.resolve(options.distDir || DIST_DIR);
  const store = createDatabase(dataDir);

  /** @type {Map<string, Set<http.ServerResponse>>} */
  const sseClients = new Map();

  // In-memory sliding-window rate limiters
  const apiBuckets = new Map();
  const authBuckets = new Map();

  function checkRate(map, ip, limit, windowMs) {
    const now = Date.now();
    let bucket = map.get(ip);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      map.set(ip, bucket);
    }
    bucket.count += 1;
    return bucket.count <= limit;
  }

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [ip, b] of apiBuckets.entries()) {
      if (now > b.resetAt) apiBuckets.delete(ip);
    }
    for (const [ip, b] of authBuckets.entries()) {
      if (now > b.resetAt) authBuckets.delete(ip);
    }
    store.pruneExpiredSessions();
  }, 120_000);
  cleanupTimer.unref();

  function broadcastShareUpdate(code, matchSnapshot) {
    const clients = sseClients.get(code);
    if (!clients || clients.size === 0) return;
    const payload = `event: update\ndata: ${JSON.stringify({
      code,
      match: matchSnapshot,
      updatedAt: new Date().toISOString(),
    })}\n\n`;
    for (const res of clients) {
      try {
        res.write(payload);
      } catch {
        clients.delete(res);
      }
    }
  }

  function broadcastShareRevoked(code) {
    const clients = sseClients.get(code);
    if (!clients || clients.size === 0) return;
    const payload = `event: revoked\ndata: ${JSON.stringify({ code })}\n\n`;
    for (const res of clients) {
      try {
        res.write(payload);
        res.end();
      } catch {
        // ignore
      }
    }
    sseClients.delete(code);
  }

  function syncSharesForOwner(ownerId, matches) {
    const shares = store.getSharesByOwner(ownerId);
    if (shares.length === 0) return;
    const matchMap = new Map((matches || []).map((m) => [m.id, m]));
    for (const share of shares) {
      const updatedMatch = matchMap.get(share.matchId);
      if (!updatedMatch) continue;
      if (
        share.match?.updatedAt !== updatedMatch.updatedAt ||
        share.match?.rounds?.length !== updatedMatch.rounds?.length ||
        share.match?.status !== updatedMatch.status
      ) {
        store.updateShareMatch(share.code, updatedMatch);
        broadcastShareUpdate(share.code, updatedMatch);
      }
    }
  }

  function getAuthUser(req) {
    const cookies = parseCookies(req);
    return store.getUserByAuthToken(cookies[AUTH_COOKIE]);
  }

  function resolveShareOwner(req, createGuestIfNeeded = false) {
    const user = getAuthUser(req);
    if (user) {
      return { ownerId: `user:${user.id}`, setCookie: null };
    }
    const cookies = parseCookies(req);
    const existingGuest = cookies[GUEST_COOKIE];
    if (existingGuest && /^[a-f0-9]{32}$/.test(existingGuest)) {
      return { ownerId: `guest:${existingGuest}`, setCookie: null };
    }
    if (!createGuestIfNeeded) {
      return { ownerId: null, setCookie: null };
    }
    const guestToken = crypto.randomBytes(16).toString('hex');
    return {
      ownerId: `guest:${guestToken}`,
      setCookie: formatCookie(GUEST_COOKIE, guestToken, req),
    };
  }

  async function handleApi(req, res, url) {
    const ip =
      String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
        .split(',')[0]
        .trim();

    if (!checkRate(apiBuckets, ip, 240, 60_000)) {
      return sendJson(res, 429, { error: 'Zu viele Anfragen. Bitte kurz warten.' });
    }

    const pathname = url.pathname;

    // Healthcheck
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', service: 'scoreblock', db: 'sqlite' });
    }

    /* ==================== AUTH ENDPOINTS ==================== */

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const user = getAuthUser(req);
      return sendJson(res, 200, {
        authenticated: Boolean(user),
        user: user ? { id: user.id, username: user.username } : null,
      });
    }

    if (pathname === '/api/auth/register' && req.method === 'POST') {
      if (!checkRate(authBuckets, ip, 25, 15 * 60_000)) {
        return sendJson(res, 429, { error: 'Zu viele Versuche. Bitte später erneut versuchen.' });
      }
      const body = await readBody(req);
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      if (!isValidUsername(username)) {
        return sendJson(res, 400, {
          error: 'Benutzername muss 3–32 Zeichen lang sein (Buchstaben, Zahlen, ., _, -).',
        });
      }
      if (password.length < 6 || password.length > 128) {
        return sendJson(res, 400, {
          error: 'Passwort muss mindestens 6 Zeichen lang sein.',
        });
      }
      if (store.findUserByUsername(username)) {
        return sendJson(res, 409, { error: 'Dieser Benutzername ist bereits vergeben.' });
      }

      const user = await store.createUser(username, password);
      const session = store.createAuthSession(user.id);

      // Seed user data if initial local workspace was provided
      const init = body.initialData;
      if (init && typeof init === 'object' && Array.isArray(init.players) && Array.isArray(init.matches)) {
        store.saveUserData(user.id, {
          players: init.players,
          playerGroups: Array.isArray(init.playerGroups) ? init.playerGroups : [],
          matches: init.matches,
          customTemplates: Array.isArray(init.customTemplates) ? init.customTemplates : [],
          settings: sanitizeSettings(init.settings),
        });
      }

      return sendJson(
        res,
        201,
        { user: { id: user.id, username: user.username } },
        { 'Set-Cookie': formatCookie(AUTH_COOKIE, session.rawToken, req) },
      );
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      if (!checkRate(authBuckets, ip, 25, 15 * 60_000)) {
        return sendJson(res, 429, { error: 'Zu viele Anmeldeversuche. Bitte kurz warten.' });
      }
      const body = await readBody(req);
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      const found = store.findUserByUsername(username);
      if (!found || !(await verifyPassword(password, found.password_hash))) {
        return sendJson(res, 401, { error: 'Benutzername oder Passwort falsch.' });
      }

      const session = store.createAuthSession(found.id);
      const data = store.getUserData(found.id);
      return sendJson(
        res,
        200,
        {
          user: { id: found.id, username: found.display_name },
          data,
        },
        { 'Set-Cookie': formatCookie(AUTH_COOKIE, session.rawToken, req) },
      );
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      const cookies = parseCookies(req);
      if (cookies[AUTH_COOKIE]) {
        store.deleteAuthToken(cookies[AUTH_COOKIE]);
      }
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': formatCookie(AUTH_COOKIE, '', req, { maxAge: 0 }) },
      );
    }

    if (pathname === '/api/auth/password' && req.method === 'POST') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Nicht angemeldet.' });

      const body = await readBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 6 || newPassword.length > 128) {
        return sendJson(res, 400, { error: 'Neues Passwort muss mindestens 6 Zeichen lang sein.' });
      }

      const fullUser = store.findUserByUsername(user.username);
      if (!fullUser || !(await verifyPassword(currentPassword, fullUser.password_hash))) {
        return sendJson(res, 401, { error: 'Aktuelles Passwort ist falsch.' });
      }

      await store.changePassword(user.id, newPassword);
      return sendJson(res, 200, { ok: true });
    }

    /* ==================== ACCOUNT DATA SYNC ==================== */

    if (pathname === '/api/account/data') {
      const user = getAuthUser(req);
      if (!user) {
        return sendJson(res, 401, { error: 'Bitte anmelden, um Daten zu synchronisieren.' });
      }

      if (req.method === 'GET') {
        const data = store.getUserData(user.id);
        return sendJson(res, 200, data);
      }

      if (req.method === 'PUT') {
        const body = await readBody(req);
        if (!Array.isArray(body.players) || !Array.isArray(body.matches)) {
          return sendJson(res, 400, { error: 'Ungültige Kontodaten.' });
        }
        const updatedAt = store.saveUserData(user.id, {
          players: body.players,
          playerGroups: Array.isArray(body.playerGroups) ? body.playerGroups : [],
          matches: body.matches,
          customTemplates: Array.isArray(body.customTemplates) ? body.customTemplates : [],
          settings: sanitizeSettings(body.settings),
        });
        syncSharesForOwner(`user:${user.id}`, body.matches);
        return sendJson(res, 200, { ok: true, updatedAt });
      }

      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    /* ==================== LIVE SHARES ==================== */

    if (pathname === '/api/shares' && req.method === 'POST') {
      const { ownerId, setCookie } = resolveShareOwner(req, true);
      const body = await readBody(req);
      const match = body.match;
      if (!match || typeof match.id !== 'string' || !Array.isArray(match.players)) {
        return sendJson(res, 400, { error: 'Ungültige Match-Daten.' });
      }

      const extraHeaders = setCookie ? { 'Set-Cookie': setCookie } : {};
      const existing = store.getShareByOwnerMatch(ownerId, match.id);
      if (existing) {
        const updatedAt = store.updateShareMatch(existing.code, match);
        broadcastShareUpdate(existing.code, match);
        return sendJson(
          res,
          200,
          { code: existing.code, createdAt: existing.createdAt, updatedAt },
          extraHeaders,
        );
      }

      let code = generateShareCode();
      for (let attempt = 0; attempt < 10; attempt++) {
        if (!store.getShareByCode(code)) break;
        code = generateShareCode();
      }

      const created = store.createShare(code, ownerId, match);
      return sendJson(
        res,
        201,
        { code: created.code, createdAt: created.createdAt, updatedAt: created.updatedAt },
        extraHeaders,
      );
    }

    const byMatchMatch = pathname.match(/^\/api\/shares\/by-match\/([a-zA-Z0-9_-]{3,64})$/);
    if (byMatchMatch && req.method === 'GET') {
      const { ownerId } = resolveShareOwner(req, false);
      if (!ownerId) return sendJson(res, 200, { shared: false, code: null });
      const existing = store.getShareByOwnerMatch(ownerId, byMatchMatch[1]);
      if (!existing) return sendJson(res, 200, { shared: false, code: null });
      return sendJson(res, 200, {
        shared: true,
        code: existing.code,
        updatedAt: existing.updatedAt,
      });
    }

    const streamMatch = pathname.match(/^\/api\/shares\/([a-zA-Z0-9]{6})\/stream$/);
    if (streamMatch && req.method === 'GET') {
      const code = streamMatch[1].toUpperCase();
      if (!SHARE_CODE_RE.test(code)) return sendJson(res, 400, { error: 'Ungültiger Code' });
      const share = store.getShareByCode(code);
      if (!share) return sendJson(res, 404, { error: 'Freigabe nicht gefunden' });

      setSecurityHeaders(res);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });

      res.write(
        `event: update\ndata: ${JSON.stringify({
          code: share.code,
          match: share.match,
          updatedAt: share.updatedAt,
        })}\n\n`,
      );

      if (!sseClients.has(code)) sseClients.set(code, new Set());
      sseClients.get(code).add(res);

      const heartbeat = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(heartbeat);
        }
      }, 25_000);

      req.on('close', () => {
        clearInterval(heartbeat);
        const set = sseClients.get(code);
        if (set) {
          set.delete(res);
          if (set.size === 0) sseClients.delete(code);
        }
      });
      return;
    }

    const shareRoute = pathname.match(/^\/api\/shares\/([a-zA-Z0-9]{6})$/);
    if (shareRoute) {
      const code = shareRoute[1].toUpperCase();
      if (!SHARE_CODE_RE.test(code)) return sendJson(res, 400, { error: 'Ungültiger Code' });
      const share = store.getShareByCode(code);

      if (req.method === 'GET') {
        if (!share) {
          return sendJson(res, 404, { error: 'Spielstand-Code nicht gefunden oder beendet' });
        }
        return sendJson(res, 200, {
          code: share.code,
          match: share.match,
          createdAt: share.createdAt,
          updatedAt: share.updatedAt,
        });
      }

      if (req.method === 'DELETE') {
        if (!share) return sendJson(res, 200, { ok: true });
        const { ownerId } = resolveShareOwner(req, false);
        if (!ownerId || share.ownerId !== ownerId) {
          return sendJson(res, 403, { error: 'Nicht berechtigt' });
        }
        store.deleteShare(code);
        broadcastShareRevoked(code);
        return sendJson(res, 200, { ok: true });
      }

      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    return sendJson(res, 404, { error: 'API endpoint not found' });
  }

  async function serveStatic(req, res, url) {
    let relPath = decodeURIComponent(url.pathname);
    if (relPath === '/') relPath = '/index.html';

    const resolved = path.resolve(distDir, `.${relPath}`);
    if (!resolved.startsWith(distDir)) {
      setSecurityHeaders(res);
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let targetFile = resolved;
    try {
      const stat = await fs.stat(targetFile);
      if (stat.isDirectory()) {
        targetFile = path.join(distDir, 'index.html');
      }
    } catch {
      targetFile = path.join(distDir, 'index.html');
    }

    try {
      const content = await fs.readFile(targetFile);
      const ext = path.extname(targetFile).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const isImmutable = targetFile.includes(`${path.sep}assets${path.sep}`);
      setSecurityHeaders(res);
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': isImmutable
          ? 'public, max-age=31536000, immutable'
          : ext === '.html' || targetFile.endsWith('sw.js')
            ? 'no-cache'
            : 'public, max-age=3600',
      });
      res.end(content);
    } catch {
      setSecurityHeaders(res);
      res.writeHead(404);
      res.end('Not found');
    }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
      } else if (req.method === 'GET' || req.method === 'HEAD') {
        await serveStatic(req, res, url);
      } else {
        sendJson(res, 405, { error: 'Method not allowed' });
      }
    } catch (err) {
      const status = err && typeof err.statusCode === 'number' ? err.statusCode : 500;
      if (!res.headersSent) {
        sendJson(res, status, { error: err?.message || 'Internal Server Error' });
      }
    }
  });

  server.on('close', () => {
    clearInterval(cleanupTimer);
    store.close();
  });

  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[scoreblock] Server listening on http://0.0.0.0:${PORT} (SQLite DB in ${DEFAULT_DATA_DIR})`,
    );
  });
}
