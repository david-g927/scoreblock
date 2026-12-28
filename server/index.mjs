import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const DIST_DIR = path.resolve(process.env.DIST_DIR || path.join(__dirname, '..', 'dist'));
const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');
const SHARES_DIR = path.join(DATA_DIR, 'shares');
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB

const SESSION_ID_RE = /^[a-zA-Z0-9_-]{16,64}$/;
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

// Active SSE subscribers per share code
/** @type {Map<string, Set<http.ServerResponse>>} */
const sseClients = new Map();

// Simple in-memory sliding-window rate limiter per IP
const rateBuckets = new Map();
function checkRateLimit(ip, limit = 180, windowMs = 60_000) {
  const now = Date.now();
  let bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateBuckets.set(ip, bucket);
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, bucket] of rateBuckets.entries()) {
    if (now > bucket.resetAt) rateBuckets.delete(ip);
  }
}, 120_000).unref();

async function ensureDirs() {
  await fs.mkdir(SESSIONS_DIR, { recursive: true });
  await fs.mkdir(SHARES_DIR, { recursive: true });
}

async function atomicWriteJson(filePath, obj) {
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(obj), 'utf8');
  await fs.rename(tmpPath, filePath);
}

async function readJsonOrNull(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

function generateShareCode() {
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += SHARE_ALPHABET[bytes[i] % SHARE_ALPHABET.length];
  }
  return code;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
}

function sendJson(res, status, payload) {
  setSecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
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

function getSessionPath(sessionId) {
  return path.join(SESSIONS_DIR, `${sessionId}.json`);
}

function getSharePath(code) {
  return path.join(SHARES_DIR, `${code}.json`);
}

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

async function syncSharesForSession(sessionId, matches) {
  // Check all existing shares belonging to this session and update their snapshots
  let files = [];
  try {
    files = await fs.readdir(SHARES_DIR);
  } catch {
    return;
  }
  const matchMap = new Map((matches || []).map((m) => [m.id, m]));
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const sharePath = path.join(SHARES_DIR, file);
    const share = await readJsonOrNull(sharePath);
    if (!share || share.sessionId !== sessionId) continue;
    const updatedMatch = matchMap.get(share.matchId);
    if (!updatedMatch) continue;
    const prevUpdated = share.match?.updatedAt;
    const prevRounds = share.match?.rounds?.length;
    if (
      prevUpdated !== updatedMatch.updatedAt ||
      prevRounds !== updatedMatch.rounds?.length ||
      share.match?.status !== updatedMatch.status
    ) {
      share.match = updatedMatch;
      share.updatedAt = new Date().toISOString();
      await atomicWriteJson(sharePath, share);
      broadcastShareUpdate(share.code, updatedMatch);
    }
  }
}

async function findExistingShare(sessionId, matchId) {
  let files = [];
  try {
    files = await fs.readdir(SHARES_DIR);
  } catch {
    return null;
  }
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const share = await readJsonOrNull(path.join(SHARES_DIR, file));
    if (share && share.sessionId === sessionId && share.matchId === matchId) {
      return share;
    }
  }
  return null;
}

async function handleApi(req, res, url) {
  const ip =
    String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();

  if (!checkRateLimit(ip)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const pathname = url.pathname;

  // Healthcheck
  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', service: 'scoreblock' });
  }

  // Session data endpoints (isolated per browser session ID)
  if (pathname === '/api/session') {
    const sessionId = String(req.headers['x-session-id'] || '').trim();
    if (!SESSION_ID_RE.test(sessionId)) {
      return sendJson(res, 400, { error: 'Ungültige oder fehlende Session-ID' });
    }

    const sessionPath = getSessionPath(sessionId);

    if (req.method === 'GET') {
      const data = await readJsonOrNull(sessionPath);
      if (!data) {
        return sendJson(res, 200, {
          exists: false,
          sessionId,
          players: [],
          playerGroups: [],
          matches: [],
          customTemplates: [],
          settings: null,
          updatedAt: null,
        });
      }
      return sendJson(res, 200, { exists: true, ...data });
    }

    if (req.method === 'PUT') {
      const body = await readBody(req);
      if (!Array.isArray(body.players) || !Array.isArray(body.matches)) {
        return sendJson(res, 400, { error: 'Ungültige Session-Daten' });
      }
      const allowedThemes = new Set(['system', 'light', 'dark']);
      const allowedDesigns = new Set(['tabletop', 'studio', 'arcade']);
      const rawSettings = body.settings && typeof body.settings === 'object' ? body.settings : null;
      const sanitizedSettings = rawSettings
        ? {
            ...(allowedThemes.has(rawSettings.theme) ? { theme: rawSettings.theme } : {}),
            ...(allowedDesigns.has(rawSettings.designStyle)
              ? { designStyle: rawSettings.designStyle }
              : {}),
            ...(typeof rawSettings.wakeLockEnabled === 'boolean'
              ? { wakeLockEnabled: rawSettings.wakeLockEnabled }
              : {}),
          }
        : undefined;
      const record = {
        sessionId,
        players: body.players,
        playerGroups: Array.isArray(body.playerGroups) ? body.playerGroups : [],
        matches: body.matches,
        customTemplates: Array.isArray(body.customTemplates) ? body.customTemplates : [],
        ...(sanitizedSettings && Object.keys(sanitizedSettings).length > 0
          ? { settings: sanitizedSettings }
          : {}),
        updatedAt: new Date().toISOString(),
      };
      await atomicWriteJson(sessionPath, record);
      // Update any active shares for this session in the background
      await syncSharesForSession(sessionId, record.matches);
      return sendJson(res, 200, { ok: true, updatedAt: record.updatedAt });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  // Create or fetch share link for a specific match
  if (pathname === '/api/shares' && req.method === 'POST') {
    const sessionId = String(req.headers['x-session-id'] || '').trim();
    if (!SESSION_ID_RE.test(sessionId)) {
      return sendJson(res, 400, { error: 'Ungültige Session-ID' });
    }
    const body = await readBody(req);
    const match = body.match;
    if (!match || typeof match.id !== 'string' || !Array.isArray(match.players)) {
      return sendJson(res, 400, { error: 'Ungültige Match-Daten' });
    }

    const existing = await findExistingShare(sessionId, match.id);
    if (existing) {
      existing.match = match;
      existing.updatedAt = new Date().toISOString();
      await atomicWriteJson(getSharePath(existing.code), existing);
      broadcastShareUpdate(existing.code, match);
      return sendJson(res, 200, {
        code: existing.code,
        createdAt: existing.createdAt,
        updatedAt: existing.updatedAt,
      });
    }

    // Generate unique 6-char code
    let code = generateShareCode();
    for (let attempt = 0; attempt < 10; attempt++) {
      const collision = await readJsonOrNull(getSharePath(code));
      if (!collision) break;
      code = generateShareCode();
    }

    const now = new Date().toISOString();
    const shareRecord = {
      code,
      sessionId,
      matchId: match.id,
      match,
      createdAt: now,
      updatedAt: now,
    };
    await atomicWriteJson(getSharePath(code), shareRecord);
    return sendJson(res, 201, { code, createdAt: now, updatedAt: now });
  }

  // Lookup active share code for a match owned by this session
  const byMatchMatch = pathname.match(/^\/api\/shares\/by-match\/([a-zA-Z0-9_-]{3,64})$/);
  if (byMatchMatch && req.method === 'GET') {
    const sessionId = String(req.headers['x-session-id'] || '').trim();
    if (!SESSION_ID_RE.test(sessionId)) {
      return sendJson(res, 400, { error: 'Ungültige Session-ID' });
    }
    const existing = await findExistingShare(sessionId, byMatchMatch[1]);
    if (!existing) {
      return sendJson(res, 200, { shared: false, code: null });
    }
    return sendJson(res, 200, {
      shared: true,
      code: existing.code,
      updatedAt: existing.updatedAt,
    });
  }

  // SSE live stream for spectators: GET /api/shares/:code/stream
  const streamMatch = pathname.match(/^\/api\/shares\/([a-zA-Z0-9]{6})\/stream$/);
  if (streamMatch && req.method === 'GET') {
    const code = streamMatch[1].toUpperCase();
    if (!SHARE_CODE_RE.test(code)) {
      return sendJson(res, 400, { error: 'Ungültiger Code' });
    }
    const share = await readJsonOrNull(getSharePath(code));
    if (!share) {
      return sendJson(res, 404, { error: 'Freigabe nicht gefunden' });
    }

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

  // Public read or owner revoke for /api/shares/:code
  const shareRoute = pathname.match(/^\/api\/shares\/([a-zA-Z0-9]{6})$/);
  if (shareRoute) {
    const code = shareRoute[1].toUpperCase();
    if (!SHARE_CODE_RE.test(code)) {
      return sendJson(res, 400, { error: 'Ungültiger Code' });
    }
    const sharePath = getSharePath(code);
    const share = await readJsonOrNull(sharePath);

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
      const sessionId = String(req.headers['x-session-id'] || '').trim();
      if (!share) {
        return sendJson(res, 200, { ok: true });
      }
      if (!SESSION_ID_RE.test(sessionId) || share.sessionId !== sessionId) {
        return sendJson(res, 403, { error: 'Nicht berechtigt' });
      }
      await fs.unlink(sharePath).catch(() => {});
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

  // Prevent directory traversal
  const resolved = path.resolve(DIST_DIR, `.${relPath}`);
  if (!resolved.startsWith(DIST_DIR)) {
    setSecurityHeaders(res);
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let targetFile = resolved;
  try {
    const stat = await fs.stat(targetFile);
    if (stat.isDirectory()) {
      targetFile = path.join(DIST_DIR, 'index.html');
    }
  } catch {
    // SPA fallback for client-side routes like /live/ABC123
    targetFile = path.join(DIST_DIR, 'index.html');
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

export function createServer() {
  return http.createServer(async (req, res) => {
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
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await ensureDirs();
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[scoreblock] Server listening on http://0.0.0.0:${PORT} (DATA_DIR=${DATA_DIR})`);
  });
}
