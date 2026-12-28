import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer } from './index.mjs';

function extractCookie(res, name) {
  const raw = res.headers.get('set-cookie') || '';
  const match = raw.match(new RegExp(`${name}=([^;]+)`));
  return match ? `${name}=${match[1]}` : '';
}

describe('ScoreBlock SQLite Accounts, Auth Cookies & Live Shares', () => {
  let server;
  let baseUrl;
  let tmpDir;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'scoreblock-sqlite-test-'));
    server = createServer({ dataDir: tmpDir });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('responds healthy with sqlite enabled', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ status: 'ok', service: 'scoreblock', db: 'sqlite' });
  });

  it('registers user with hashed password, sets HttpOnly cookie, syncs across devices and supports logout', async () => {
    // 1. Register David with initial local data
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'David',
        password: 'super-secret-password',
        initialData: {
          players: [{ id: 'p1', name: 'David', color: '#166534', createdAt: '' }],
          playerGroups: [{ id: 'grp1', name: 'WG-Abend', playerIds: ['p1'], createdAt: '' }],
          matches: [],
          customTemplates: [],
          settings: { theme: 'dark', designStyle: 'studio', wakeLockEnabled: true },
        },
      }),
    });
    expect(regRes.status).toBe(201);
    const setCookieHeader = regRes.headers.get('set-cookie') || '';
    expect(setCookieHeader).toContain('HttpOnly');
    expect(setCookieHeader).toContain('SameSite=Lax');
    const cookieDevice1 = extractCookie(regRes, 'scoreblock_auth');
    expect(cookieDevice1).toContain('scoreblock_auth=');

    // 2. Duplicate username rejected (case-insensitive)
    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'david', password: 'another-password' }),
    });
    expect(dupRes.status).toBe(409);

    // 3. /api/auth/me recognizes logged-in cookie automatically
    const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookieDevice1 } });
    const me = await meRes.json();
    expect(me.authenticated).toBe(true);
    expect(me.user.username).toBe('David');

    // 4. Wrong password rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'david', password: 'wrong-password' }),
    });
    expect(badLogin.status).toBe(401);

    // 5. Login from second device retrieves all players, groups & settings
    const loginDevice2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'david', password: 'super-secret-password' }),
    });
    expect(loginDevice2.status).toBe(200);
    const loginBody = await loginDevice2.json();
    expect(loginBody.data.players[0].name).toBe('David');
    expect(loginBody.data.playerGroups[0].name).toBe('WG-Abend');
    expect(loginBody.data.settings).toEqual({
      theme: 'dark',
      designStyle: 'studio',
      wakeLockEnabled: true,
    });

    // 6. Logout invalidates Device 1 cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieDevice1 },
    });
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await (
      await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookieDevice1 } })
    ).json();
    expect(meAfterLogout.authenticated).toBe(false);
  });

  it('syncs live shares across authenticated account updates and enforces owner revoke', async () => {
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'HostUser', password: 'password123' }),
    });
    const hostCookie = extractCookie(reg, 'scoreblock_auth');

    const regOther = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'OtherUser', password: 'password123' }),
    });
    const otherCookie = extractCookie(regOther, 'scoreblock_auth');

    const matchV1 = {
      id: 'm_acct_share',
      gameId: 'flip7',
      title: 'Flip 7 Runde',
      players: [{ id: 'p1', name: 'Max', color: '#10b981' }],
      status: 'active',
      createdAt: '2026-12-28T20:00:00Z',
      updatedAt: '2026-12-28T20:01:00Z',
      dealerIndex: 0,
      config: { winCondition: 'highest', targetScore: 200 },
      rounds: [],
    };

    const shareRes = await fetch(`${baseUrl}/api/shares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ match: matchV1 }),
    });
    expect(shareRes.status).toBe(201);
    const { code } = await shareRes.json();
    expect(code).toMatch(/^[A-Z2-9]{6}$/);

    // Account data sync automatically updates the shared match snapshot
    const matchV2 = {
      ...matchV1,
      updatedAt: '2026-12-28T20:05:00Z',
      rounds: [{ id: 'r1', roundNumber: 1, scores: { p1: 77 }, timestamp: '2026-12-28T20:05:00Z' }],
    };
    const saveRes = await fetch(`${baseUrl}/api/account/data`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ players: [], playerGroups: [], matches: [matchV2], customTemplates: [] }),
    });
    expect(saveRes.status).toBe(200);

    const pub = await (await fetch(`${baseUrl}/api/shares/${code}`)).json();
    expect(pub.match.rounds[0].scores.p1).toBe(77);

    // Other user cannot revoke
    const forbidden = await fetch(`${baseUrl}/api/shares/${code}`, {
      method: 'DELETE',
      headers: { Cookie: otherCookie },
    });
    expect(forbidden.status).toBe(403);

    // Owner revokes
    const revoked = await fetch(`${baseUrl}/api/shares/${code}`, {
      method: 'DELETE',
      headers: { Cookie: hostCookie },
    });
    expect(revoked.status).toBe(200);
    expect((await fetch(`${baseUrl}/api/shares/${code}`)).status).toBe(404);
  });
});
