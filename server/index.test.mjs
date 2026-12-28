import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('ScoreBlock Backend API (sessions & live shares)', () => {
  let server;
  let baseUrl;
  let tmpDir;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'scoreblock-test-'));
    process.env.DATA_DIR = tmpDir;
    const mod = await import('./index.mjs');
    await fs.mkdir(path.join(tmpDir, 'sessions'), { recursive: true });
    await fs.mkdir(path.join(tmpDir, 'shares'), { recursive: true });
    server = mod.createServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('responds healthy on /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
  });

  it('isolates data per browser session ID', async () => {
    const sidA = 'sb_aaaaaaaaaaaaaaaa1111111111111111';
    const sidB = 'sb_bbbbbbbbbbbbbbbb2222222222222222';

    const putA = await fetch(`${baseUrl}/api/session`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': sidA },
      body: JSON.stringify({
        players: [{ id: 'p1', name: 'Alice', color: '#4f46e5', createdAt: '' }],
        playerGroups: [{ id: 'grp_1', name: 'WG-Abend', playerIds: ['p1'], createdAt: '' }],
        matches: [],
        customTemplates: [],
        settings: { theme: 'dark', designStyle: 'arcade', wakeLockEnabled: false },
      }),
    });
    expect(putA.status).toBe(200);

    const getA = await (await fetch(`${baseUrl}/api/session`, { headers: { 'X-Session-Id': sidA } })).json();
    const getB = await (await fetch(`${baseUrl}/api/session`, { headers: { 'X-Session-Id': sidB } })).json();

    expect(getA.exists).toBe(true);
    expect(getA.players[0].name).toBe('Alice');
    expect(getA.playerGroups[0].name).toBe('WG-Abend');
    expect(getA.settings).toEqual({ theme: 'dark', designStyle: 'arcade', wakeLockEnabled: false });
    expect(getB.exists).toBe(false);
    expect(getB.players).toEqual([]);
  });

  it('creates, updates via session sync, reads publicly, and revokes a live share', async () => {
    const sid = 'sb_cccccccccccccccc3333333333333333';
    const matchV1 = {
      id: 'm_share1',
      gameId: 'flip7',
      title: 'Flip 7 Abend',
      players: [{ id: 'p1', name: 'Max', color: '#10b981' }],
      status: 'active',
      createdAt: '2026-12-26T18:00:00Z',
      updatedAt: '2026-12-26T18:01:00Z',
      dealerIndex: 0,
      config: { winCondition: 'highest', targetScore: 200 },
      rounds: [],
    };

    const shareRes = await fetch(`${baseUrl}/api/shares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': sid },
      body: JSON.stringify({ match: matchV1 }),
    });
    expect(shareRes.status).toBe(201);
    const { code } = await shareRes.json();
    expect(code).toMatch(/^[A-Z2-9]{6}$/);

    // Session update propagates new round into shared snapshot
    const matchV2 = {
      ...matchV1,
      updatedAt: '2026-12-26T18:05:00Z',
      rounds: [{ id: 'r1', roundNumber: 1, scores: { p1: 42 }, timestamp: '2026-12-26T18:05:00Z' }],
    };
    await fetch(`${baseUrl}/api/session`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': sid },
      body: JSON.stringify({ players: [], matches: [matchV2], customTemplates: [] }),
    });

    const pub = await (await fetch(`${baseUrl}/api/shares/${code}`)).json();
    expect(pub.match.rounds.length).toBe(1);
    expect(pub.match.rounds[0].scores.p1).toBe(42);

    // Other session cannot revoke
    const forbidden = await fetch(`${baseUrl}/api/shares/${code}`, {
      method: 'DELETE',
      headers: { 'X-Session-Id': 'sb_otherotherotherother1234567890' },
    });
    expect(forbidden.status).toBe(403);

    // Owner revokes
    const revoked = await fetch(`${baseUrl}/api/shares/${code}`, {
      method: 'DELETE',
      headers: { 'X-Session-Id': sid },
    });
    expect(revoked.status).toBe(200);

    const after = await fetch(`${baseUrl}/api/shares/${code}`);
    expect(after.status).toBe(404);
  });
});
