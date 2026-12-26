import type { CustomTemplate, Match, PlayerProfile } from '../types/game';

const SESSION_STORAGE_KEY = 'scoreblock-browser-session-id';
const SESSION_ID_RE = /^[a-zA-Z0-9_-]{16,64}$/;

function generateSessionId(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `sb_${hex}`;
}

export function getBrowserSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && SESSION_ID_RE.test(existing)) {
      return existing;
    }
    const created = generateSessionId();
    localStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return generateSessionId();
  }
}

export function setBrowserSessionId(nextId: string): boolean {
  const trimmed = nextId.trim();
  if (!SESSION_ID_RE.test(trimmed)) return false;
  localStorage.setItem(SESSION_STORAGE_KEY, trimmed);
  return true;
}

export function isValidSessionId(id: string): boolean {
  return SESSION_ID_RE.test(id.trim());
}

export function getApiBase(): string {
  // Always resolve against origin root so /live/:code routes also hit /api/...
  return `${window.location.origin}/api`;
}

export function buildLiveShareUrl(code: string): string {
  const normalized = code.trim().toUpperCase();
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${window.location.origin}${prefix}/live/${normalized}`;
}

export interface ServerSessionPayload {
  exists?: boolean;
  sessionId?: string;
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: CustomTemplate[];
  updatedAt?: string | null;
}

export async function fetchServerSession(
  sessionId = getBrowserSessionId(),
): Promise<ServerSessionPayload | null> {
  try {
    const res = await fetch(`${getApiBase()}/session`, {
      method: 'GET',
      headers: { 'X-Session-Id': sessionId },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as ServerSessionPayload;
  } catch {
    return null;
  }
}

export async function saveServerSession(
  payload: Pick<ServerSessionPayload, 'players' | 'matches' | 'customTemplates'>,
  sessionId = getBrowserSessionId(),
): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBase()}/session`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': sessionId,
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface ShareInfo {
  code: string;
  createdAt?: string;
  updatedAt?: string;
}

export async function createOrUpdateShare(match: Match): Promise<ShareInfo> {
  const res = await fetch(`${getApiBase()}/shares`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Session-Id': getBrowserSessionId(),
    },
    body: JSON.stringify({ match }),
  });
  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.includes('application/json')) {
    throw new Error(
      'Live-Teilen benötigt den ScoreBlock-Server (aktuell offline oder statische Vorschau).',
    );
  }
  return (await res.json()) as ShareInfo;
}

export async function getShareForMatch(matchId: string): Promise<string | null> {
  try {
    const res = await fetch(`${getApiBase()}/shares/by-match/${encodeURIComponent(matchId)}`, {
      headers: { 'X-Session-Id': getBrowserSessionId() },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = (await res.json()) as { shared: boolean; code: string | null };
    return data.shared ? data.code : null;
  } catch {
    return null;
  }
}

export async function revokeShare(code: string): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBase()}/shares/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: { 'X-Session-Id': getBrowserSessionId() },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface SharedMatchResponse {
  code: string;
  match: Match;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchSharedMatch(code: string): Promise<SharedMatchResponse> {
  const normalized = code.trim().toUpperCase();
  const res = await fetch(`${getApiBase()}/shares/${encodeURIComponent(normalized)}`, {
    cache: 'no-store',
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('Server nicht erreichbar.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Code nicht gefunden');
  }
  return data as SharedMatchResponse;
}
