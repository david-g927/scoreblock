import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;
const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000; // 365 days

export function isValidUsername(username) {
  return typeof username === 'string' && USERNAME_RE.test(username.trim());
}

export function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derived) => {
      if (err) return reject(err);
      resolve(`scrypt$${salt}$${derived.toString('hex')}`);
    });
  });
}

export function verifyPassword(password, storedHash) {
  return new Promise((resolve, reject) => {
    if (typeof storedHash !== 'string') return resolve(false);
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return resolve(false);
    const [, salt, keyHex] = parts;
    const expected = Buffer.from(keyHex, 'hex');
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derived) => {
      if (err) return reject(err);
      if (derived.length !== expected.length) return resolve(false);
      resolve(crypto.timingSafeEqual(derived, expected));
    });
  });
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createDatabase(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'scoreblock.sqlite');
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);

    CREATE TABLE IF NOT EXISTS user_data (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      players_json TEXT NOT NULL DEFAULT '[]',
      player_groups_json TEXT NOT NULL DEFAULT '[]',
      matches_json TEXT NOT NULL DEFAULT '[]',
      custom_templates_json TEXT NOT NULL DEFAULT '[]',
      settings_json TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shares (
      code TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      match_id TEXT NOT NULL,
      match_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_shares_owner_match ON shares(owner_id, match_id);
  `);

  const stmts = {
    getUserByUsername: db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE'),
    getUserById: db.prepare('SELECT id, display_name, created_at FROM users WHERE id = ?'),
    insertUser: db.prepare(
      'INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
    ),
    updatePassword: db.prepare('UPDATE users SET password_hash = ? WHERE id = ?'),
    insertAuthSession: db.prepare(
      'INSERT INTO auth_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    ),
    getAuthSession: db.prepare(`
      SELECT s.token_hash, s.user_id, s.expires_at, u.display_name
      FROM auth_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `),
    deleteAuthSession: db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?'),
    pruneExpiredSessions: db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?'),
    getUserData: db.prepare('SELECT * FROM user_data WHERE user_id = ?'),
    upsertUserData: db.prepare(`
      INSERT INTO user_data (user_id, players_json, player_groups_json, matches_json, custom_templates_json, settings_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        players_json = excluded.players_json,
        player_groups_json = excluded.player_groups_json,
        matches_json = excluded.matches_json,
        custom_templates_json = excluded.custom_templates_json,
        settings_json = excluded.settings_json,
        updated_at = excluded.updated_at
    `),
    getShareByCode: db.prepare('SELECT * FROM shares WHERE code = ?'),
    getShareByOwnerMatch: db.prepare('SELECT * FROM shares WHERE owner_id = ? AND match_id = ?'),
    getSharesByOwner: db.prepare('SELECT * FROM shares WHERE owner_id = ?'),
    insertShare: db.prepare(
      'INSERT INTO shares (code, owner_id, match_id, match_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    ),
    updateShareMatch: db.prepare('UPDATE shares SET match_json = ?, updated_at = ? WHERE code = ?'),
    deleteShare: db.prepare('DELETE FROM shares WHERE code = ?'),
  };

  function safeParse(str, fallback) {
    if (!str) return fallback;
    try {
      return JSON.parse(str);
    } catch {
      return fallback;
    }
  }

  return {
    db,
    close() {
      db.close();
    },

    findUserByUsername(username) {
      return stmts.getUserByUsername.get(username.trim()) || null;
    },

    async createUser(username, password) {
      const displayName = username.trim();
      const id = `usr_${crypto.randomBytes(8).toString('hex')}`;
      const passwordHash = await hashPassword(password);
      const now = new Date().toISOString();
      stmts.insertUser.run(id, displayName.toLowerCase(), displayName, passwordHash, now);
      return { id, username: displayName, createdAt: now };
    },

    async changePassword(userId, newPassword) {
      const passwordHash = await hashPassword(newPassword);
      stmts.updatePassword.run(passwordHash, userId);
    },

    createAuthSession(userId) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
      stmts.insertAuthSession.run(tokenHash, userId, now.toISOString(), expiresAt);
      return { rawToken, expiresAt };
    },

    getUserByAuthToken(rawToken) {
      if (!rawToken || typeof rawToken !== 'string') return null;
      const row = stmts.getAuthSession.get(hashToken(rawToken));
      if (!row) return null;
      if (new Date(row.expires_at).getTime() <= Date.now()) {
        stmts.deleteAuthSession.run(row.token_hash);
        return null;
      }
      return { id: row.user_id, username: row.display_name };
    },

    deleteAuthToken(rawToken) {
      if (!rawToken) return;
      stmts.deleteAuthSession.run(hashToken(rawToken));
    },

    pruneExpiredSessions() {
      stmts.pruneExpiredSessions.run(new Date().toISOString());
    },

    getUserData(userId) {
      const row = stmts.getUserData.get(userId);
      if (!row) {
        return {
          exists: false,
          players: [],
          playerGroups: [],
          matches: [],
          customTemplates: [],
          settings: null,
          updatedAt: null,
        };
      }
      return {
        exists: true,
        players: safeParse(row.players_json, []),
        playerGroups: safeParse(row.player_groups_json, []),
        matches: safeParse(row.matches_json, []),
        customTemplates: safeParse(row.custom_templates_json, []),
        settings: safeParse(row.settings_json, null),
        updatedAt: row.updated_at,
      };
    },

    saveUserData(userId, data) {
      const now = new Date().toISOString();
      stmts.upsertUserData.run(
        userId,
        JSON.stringify(data.players ?? []),
        JSON.stringify(data.playerGroups ?? []),
        JSON.stringify(data.matches ?? []),
        JSON.stringify(data.customTemplates ?? []),
        data.settings ? JSON.stringify(data.settings) : null,
        now,
      );
      return now;
    },

    getShareByCode(code) {
      const row = stmts.getShareByCode.get(code);
      if (!row) return null;
      return {
        code: row.code,
        ownerId: row.owner_id,
        matchId: row.match_id,
        match: safeParse(row.match_json, null),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    },

    getShareByOwnerMatch(ownerId, matchId) {
      const row = stmts.getShareByOwnerMatch.get(ownerId, matchId);
      if (!row) return null;
      return {
        code: row.code,
        ownerId: row.owner_id,
        matchId: row.match_id,
        match: safeParse(row.match_json, null),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    },

    getSharesByOwner(ownerId) {
      return stmts.getSharesByOwner.all(ownerId).map((row) => ({
        code: row.code,
        ownerId: row.owner_id,
        matchId: row.match_id,
        match: safeParse(row.match_json, null),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
    },

    createShare(code, ownerId, match) {
      const now = new Date().toISOString();
      stmts.insertShare.run(code, ownerId, match.id, JSON.stringify(match), now, now);
      return { code, ownerId, matchId: match.id, match, createdAt: now, updatedAt: now };
    },

    updateShareMatch(code, match) {
      const now = new Date().toISOString();
      stmts.updateShareMatch.run(JSON.stringify(match), now, code);
      return now;
    },

    deleteShare(code) {
      stmts.deleteShare.run(code);
    },
  };
}
