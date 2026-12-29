import type {
  AuthUser,
  CustomTemplate,
  DesignStyle,
  KeypadMode,
  Match,
  PlayerGroup,
  PlayerProfile,
  ThemeMode,
  UserSettings,
} from '../types/game';

const PREFS_COOKIE_NAME = 'scoreblock_prefs';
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
    const validKeypad: KeypadMode[] = ['auto', 'always', 'system'];
    const out: Partial<UserSettings> = {};
    if (parsed.theme && validTheme.includes(parsed.theme)) out.theme = parsed.theme;
    if (parsed.designStyle && validDesign.includes(parsed.designStyle)) {
      out.designStyle = parsed.designStyle;
    }
    if (typeof parsed.wakeLockEnabled === 'boolean') {
      out.wakeLockEnabled = parsed.wakeLockEnabled;
    }
    if (parsed.keypadMode && validKeypad.includes(parsed.keypadMode)) {
      out.keypadMode = parsed.keypadMode;
    }
    return out;
  } catch {
    return null;
  }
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

export interface AccountDataPayload {
  exists?: boolean;
  players: PlayerProfile[];
  playerGroups?: PlayerGroup[];
  matches: Match[];
  customTemplates: CustomTemplate[];
  settings?: Partial<UserSettings> | null;
  updatedAt?: string | null;
}

export async function fetchAuthMe(): Promise<{
  reachable: boolean;
  authenticated: boolean;
  user: AuthUser | null;
}> {
  try {
    const res = await fetch(`${getApiBase()}/auth/me`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      return { reachable: false, authenticated: false, user: null };
    }
    const data = (await res.json()) as { authenticated: boolean; user: AuthUser | null };
    return { reachable: true, authenticated: Boolean(data.authenticated), user: data.user };
  } catch {
    return { reachable: false, authenticated: false, user: null };
  }
}

export async function registerAccount(
  username: string,
  password: string,
  initialData?: AccountDataPayload,
): Promise<{ user: AuthUser }> {
  const res = await fetch(`${getApiBase()}/auth/register`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, initialData }),
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('Server nicht erreichbar.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Registrierung fehlgeschlagen.');
  }
  return data as { user: AuthUser };
}

export async function loginAccount(
  username: string,
  password: string,
): Promise<{ user: AuthUser; data: AccountDataPayload }> {
  const res = await fetch(`${getApiBase()}/auth/login`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('Server nicht erreichbar.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Anmeldung fehlgeschlagen.');
  }
  return data as { user: AuthUser; data: AccountDataPayload };
}

export async function logoutAccount(): Promise<void> {
  try {
    await fetch(`${getApiBase()}/auth/logout`, {
      method: 'POST',
      credentials: 'same-origin',
    });
  } catch {
    // ignore offline logout
  }
}

export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const res = await fetch(`${getApiBase()}/auth/password`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('Server nicht erreichbar.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Passwort konnte nicht geändert werden.');
  }
}

export async function fetchAccountData(): Promise<AccountDataPayload | null> {
  try {
    const res = await fetch(`${getApiBase()}/account/data`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as AccountDataPayload;
  } catch {
    return null;
  }
}

export async function saveAccountData(
  payload: Pick<
    AccountDataPayload,
    'players' | 'playerGroups' | 'matches' | 'customTemplates' | 'settings'
  >,
): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBase()}/account/data`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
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
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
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
      credentials: 'same-origin',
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
      credentials: 'same-origin',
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
