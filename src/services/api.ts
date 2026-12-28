import type {
  CustomTemplate,
  DesignStyle,
  Match,
  PlayerGroup,
  PlayerProfile,
  ThemeMode,
  UserSettings,
} from '../types/game';

const SESSION_STORAGE_KEY = 'scoreblock-browser-session-id';
const SESSION_COOKIE_NAME = 'scoreblock_session_id';
const PREFS_COOKIE_NAME = 'scoreblock_prefs';
const SESSION_ID_RE = /^[a-zA-Z0-9_-]{16,64}$/;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const pairs = document.cookie.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

export function savePreferencesCookie(settings: UserSettings) {
  try {
    writeCookie(PREFS_COOKIE_NAME, JSON.stringify(settings));
  } catch {
    // ignore cookie errors
  }
}

export function readPreferencesCookie(): Partial<UserSettings> | null {
  const raw = readCookie(PREFS_COOKIE_NAME);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const validTheme: ThemeMode[] = ['system', 'light', 'dark'];
    const validDesign: DesignStyle[] = ['tabletop', 'studio', 'arcade'];
    const out: Partial<UserSettings> = {};
    if (parsed.theme && validTheme.includes(parsed.theme)) out.theme = parsed.theme;
    if (parsed.designStyle && validDesign.includes(parsed.designStyle)) {
      out.designStyle = parsed.designStyle;
    }
    if (typeof parsed.wakeLockEnabled === 'boolean') {
      out.wakeLockEnabled = parsed.wakeLockEnabled;
    }
    return out;
  } catch {
    return null;
  }
}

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
    const fromStorage = localStorage.getItem(SESSION_STORAGE_KEY);
    if (fromStorage && SESSION_ID_RE.test(fromStorage)) {
      // Ensure cookie stays in sync with localStorage
      if (readCookie(SESSION_COOKIE_NAME) !== fromStorage) {
        writeCookie(SESSION_COOKIE_NAME, fromStorage);
      }
      return fromStorage;
    }

    // Fallback to persistent cookie (survives localStorage clears!)
    const fromCookie = readCookie(SESSION_COOKIE_NAME);
    if (fromCookie && SESSION_ID_RE.test(fromCookie)) {
      localStorage.setItem(SESSION_STORAGE_KEY, fromCookie);
      return fromCookie;
    }

    const created = generateSessionId();
    localStorage.setItem(SESSION_STORAGE_KEY, created);
    writeCookie(SESSION_COOKIE_NAME, created);
    return created;
  } catch {
    return generateSessionId();
  }
}

export function setBrowserSessionId(nextId: string): boolean {
  const trimmed = nextId.trim();
  if (!SESSION_ID_RE.test(trimmed)) return false;
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, trimmed);
  } catch {
    // ignore
  }
  writeCookie(SESSION_COOKIE_NAME, trimmed);
  return true;
}

export function isValidSessionId(id: string): boolean {
  return SESSION_ID_RE.test(id.trim());
}

export function getApiBase(): string {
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
  playerGroups?: PlayerGroup[];
  matches: Match[];
  customTemplates: CustomTemplate[];
  settings?: Partial<UserSettings>;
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
  payload: Pick<
    ServerSessionPayload,
    'players' | 'playerGroups' | 'matches' | 'customTemplates' | 'settings'
  >,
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
