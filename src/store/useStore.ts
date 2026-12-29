import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PLAYER_COLORS } from '../data/games';
import type {
  AppBackupData,
  AuthUser,
  CustomTemplate,
  DesignStyle,
  GameConfig,
  KeypadMode,
  KniffelFieldKey,
  Match,
  MatchPlayer,
  MatchRound,
  PlayerGroup,
  PlayerProfile,
  QwixxColor,
  QwixxPlayerSheet,
  SevenWondersPlayerSheet,
  ThemeMode,
  UserSettings,
} from '../types/game';

function emptyQwixxSheet(): QwixxPlayerSheet {
  return {
    rows: { red: [], yellow: [], green: [], blue: [] },
    locks: { red: false, yellow: false, green: false, blue: false },
    misses: 0,
  };
}

function emptySevenWondersSheet(): SevenWondersPlayerSheet {
  return {
    military: 0,
    treasury: 0,
    wonders: 0,
    civilian: 0,
    commercial: 0,
    guilds: 0,
    scienceTablet: 0,
    scienceCompass: 0,
    scienceGear: 0,
  };
}

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

interface ScoreBlockStore {
  players: PlayerProfile[];
  playerGroups: PlayerGroup[];
  matches: Match[];
  customTemplates: CustomTemplate[];
  theme: ThemeMode;
  designStyle: DesignStyle;
  wakeLockEnabled: boolean;
  keypadMode: KeypadMode;
  authUser: AuthUser | null;
  authChecked: boolean;
  serverSyncStatus: 'connecting' | 'synced' | 'offline' | 'local';
  setAuthUser: (user: AuthUser | null) => void;
  setAuthChecked: (checked: boolean) => void;
  setServerSyncStatus: (status: 'connecting' | 'synced' | 'offline' | 'local') => void;

  // Player actions
  addPlayer: (name: string, color?: string) => PlayerProfile;
  updatePlayer: (id: string, patch: Partial<Pick<PlayerProfile, 'name' | 'color'>>) => void;
  deletePlayer: (id: string) => void;

  // Player group actions
  savePlayerGroup: (group: { id?: string; name: string; playerIds: string[] }) => PlayerGroup;
  deletePlayerGroup: (id: string) => void;

  // Template actions
  saveTemplate: (tpl: Omit<CustomTemplate, 'id' | 'createdAt'> & { id?: string }) => CustomTemplate;
  deleteTemplate: (id: string) => void;

  // Match lifecycle
  createMatch: (params: {
    gameId: string;
    title: string;
    players: MatchPlayer[];
    config: GameConfig;
    customTemplate?: CustomTemplate;
    dealerIndex?: number;
  }) => Match;
  deleteMatch: (matchId: string) => void;
  finishMatch: (matchId: string) => void;
  reopenMatch: (matchId: string) => void;
  updateMatchConfig: (matchId: string, patch: Partial<GameConfig>) => void;
  renameMatch: (matchId: string, title: string) => void;
  addPlayerToMatch: (matchId: string, player: MatchPlayer) => void;
  setDealerIndex: (matchId: string, index: number) => void;
  setBockRemaining: (matchId: string, count: number) => void;
  rotateDealer: (matchId: string) => void;

  // Round operations
  addRound: (matchId: string, round: Omit<MatchRound, 'id' | 'roundNumber' | 'timestamp'>) => void;
  updateRound: (
    matchId: string,
    roundId: string,
    patch: Partial<Pick<MatchRound, 'scores' | 'meta'>>,
  ) => void;
  deleteRound: (matchId: string, roundId: string) => void;
  undoLastRound: (matchId: string) => void;

  // Kniffel operations
  setKniffelField: (
    matchId: string,
    playerId: string,
    field: KniffelFieldKey,
    value: number | null,
  ) => void;
  setKniffelExtraCount: (matchId: string, playerId: string, count: number) => void;

  // Qwixx operations
  toggleQwixxNumber: (matchId: string, playerId: string, color: QwixxColor, num: number) => void;
  toggleQwixxLock: (matchId: string, playerId: string, color: QwixxColor) => void;
  setQwixxMisses: (matchId: string, playerId: string, misses: number) => void;

  // 7 Wonders operations
  setSevenWondersField: (
    matchId: string,
    playerId: string,
    field: keyof SevenWondersPlayerSheet,
    value: number,
  ) => void;

  // Category template operations
  setCategoryScore: (
    matchId: string,
    categoryId: string,
    playerId: string,
    value: number | null,
  ) => void;

  // Settings & Backup
  setTheme: (theme: ThemeMode) => void;
  setDesignStyle: (style: DesignStyle) => void;
  setWakeLockEnabled: (enabled: boolean) => void;
  setKeypadMode: (mode: KeypadMode) => void;
  applySettings: (settings: Partial<UserSettings>) => void;
  exportBackup: () => AppBackupData;
  importBackup: (data: AppBackupData, mode?: 'merge' | 'replace') => void;
  resetAllData: () => void;
}

export const useStore = create<ScoreBlockStore>()(
  persist(
    (set, get) => ({
      players: [],
      playerGroups: [],
      matches: [],
      customTemplates: [],
      theme: 'system',
      designStyle: 'tabletop',
      wakeLockEnabled: true,
      keypadMode: 'auto',
      authUser: null,
      authChecked: false,
      serverSyncStatus: 'connecting',
      setAuthUser: (authUser) => set({ authUser }),
      setAuthChecked: (authChecked) => set({ authChecked }),
      setServerSyncStatus: (serverSyncStatus) => set({ serverSyncStatus }),

      addPlayer: (name, color) => {
        const trimmed = name.trim();
        const existingColors = get().players.map((p) => p.color);
        const nextColor =
          color ||
          PLAYER_COLORS.find((c) => !existingColors.includes(c)) ||
          PLAYER_COLORS[get().players.length % PLAYER_COLORS.length];
        const profile: PlayerProfile = {
          id: makeId('pl'),
          name: trimmed,
          color: nextColor,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ players: [...s.players, profile] }));
        return profile;
      },

      updatePlayer: (id, patch) => {
        set((s) => ({
          players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }));
      },

      deletePlayer: (id) => {
        set((s) => ({
          players: s.players.filter((p) => p.id !== id),
          playerGroups: s.playerGroups.map((g) => ({
            ...g,
            playerIds: g.playerIds.filter((pid) => pid !== id),
          })),
        }));
      },

      savePlayerGroup: ({ id, name, playerIds }) => {
        const existing = id ? get().playerGroups.find((g) => g.id === id) : undefined;
        const saved: PlayerGroup = {
          id: existing?.id ?? makeId('grp'),
          name: name.trim(),
          playerIds,
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
        set((s) => ({
          playerGroups: existing
            ? s.playerGroups.map((g) => (g.id === saved.id ? saved : g))
            : [saved, ...s.playerGroups],
        }));
        return saved;
      },

      deletePlayerGroup: (id) => {
        set((s) => ({
          playerGroups: s.playerGroups.filter((g) => g.id !== id),
        }));
      },

      saveTemplate: (tpl) => {
        const existing = tpl.id ? get().customTemplates.find((t) => t.id === tpl.id) : undefined;
        const saved: CustomTemplate = {
          ...tpl,
          id: existing?.id ?? makeId('tpl'),
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
        set((s) => ({
          customTemplates: existing
            ? s.customTemplates.map((t) => (t.id === saved.id ? saved : t))
            : [saved, ...s.customTemplates],
        }));
        return saved;
      },

      deleteTemplate: (id) => {
        set((s) => ({
          customTemplates: s.customTemplates.filter((t) => t.id !== id),
        }));
      },

      createMatch: ({ gameId, title, players, config, customTemplate, dealerIndex = 0 }) => {
        const now = new Date().toISOString();
        const kniffelState =
          gameId === 'kniffel'
            ? Object.fromEntries(players.map((p) => [p.id, { fields: {}, extraKniffels: 0 }]))
            : undefined;
        const qwixxState =
          gameId === 'qwixx'
            ? Object.fromEntries(players.map((p) => [p.id, emptyQwixxSheet()]))
            : undefined;
        const sevenWondersState =
          gameId === 'sevenwonders'
            ? Object.fromEntries(players.map((p) => [p.id, emptySevenWondersSheet()]))
            : undefined;
        const categoryScores =
          customTemplate?.mode === 'categories'
            ? Object.fromEntries(
                (customTemplate.categories ?? []).map((c) => [
                  c.id,
                  Object.fromEntries(players.map((p) => [p.id, null])),
                ]),
              )
            : undefined;

        const match: Match = {
          id: makeId('m'),
          gameId,
          customTemplate,
          title,
          players,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          dealerIndex,
          config,
          rounds: [],
          kniffelState,
          qwixxState,
          sevenWondersState,
          categoryScores,
          bockRemaining: 0,
        };
        set((s) => ({ matches: [match, ...s.matches] }));
        return match;
      },

      deleteMatch: (matchId) => {
        set((s) => ({ matches: s.matches.filter((m) => m.id !== matchId) }));
      },

      finishMatch: (matchId) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId ? { ...m, status: 'finished', finishedAt: now, updatedAt: now } : m,
          ),
        }));
      },

      reopenMatch: (matchId) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId
              ? { ...m, status: 'active', finishedAt: undefined, updatedAt: now }
              : m,
          ),
        }));
      },

      updateMatchConfig: (matchId, patch) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId ? { ...m, config: { ...m.config, ...patch }, updatedAt: now } : m,
          ),
        }));
      },

      renameMatch: (matchId, title) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId ? { ...m, title: trimmed, updatedAt: now } : m,
          ),
        }));
      },

      addPlayerToMatch: (matchId, player) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId || m.players.some((p) => p.id === player.id)) return m;
            return {
              ...m,
              players: [...m.players, player],
              kniffelState: m.kniffelState
                ? { ...m.kniffelState, [player.id]: { fields: {}, extraKniffels: 0 } }
                : undefined,
              qwixxState: m.qwixxState
                ? { ...m.qwixxState, [player.id]: emptyQwixxSheet() }
                : undefined,
              sevenWondersState: m.sevenWondersState
                ? { ...m.sevenWondersState, [player.id]: emptySevenWondersSheet() }
                : undefined,
              updatedAt: now,
            };
          }),
        }));
      },

      setDealerIndex: (matchId, index) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId
              ? {
                  ...m,
                  dealerIndex:
                    ((index % Math.max(1, m.players.length)) + Math.max(1, m.players.length)) %
                    Math.max(1, m.players.length),
                  updatedAt: now,
                }
              : m,
          ),
        }));
      },

      setBockRemaining: (matchId, count) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId ? { ...m, bockRemaining: Math.max(0, count), updatedAt: now } : m,
          ),
        }));
      },

      rotateDealer: (matchId) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId
              ? {
                  ...m,
                  dealerIndex: (m.dealerIndex + 1) % Math.max(1, m.players.length),
                  updatedAt: now,
                }
              : m,
          ),
        }));
      },

      addRound: (matchId, roundInput) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const newRound: MatchRound = {
              id: makeId('r'),
              roundNumber: m.rounds.length + 1,
              scores: roundInput.scores,
              meta: roundInput.meta,
              timestamp: now,
            };
            let nextBock = m.bockRemaining ?? 0;
            if (m.gameId === 'doppelkopf' && m.config.dokoTrackBock) {
              if (nextBock > 0) nextBock -= 1;
              if (roundInput.meta?.doppelkopf?.triggeredNewBock) {
                nextBock += m.players.length;
              }
            }
            return {
              ...m,
              rounds: [...m.rounds, newRound],
              bockRemaining: nextBock,
              updatedAt: now,
            };
          }),
        }));
      },

      updateRound: (matchId, roundId, patch) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            return {
              ...m,
              rounds: m.rounds.map((r) => (r.id === roundId ? { ...r, ...patch } : r)),
              updatedAt: now,
            };
          }),
        }));
      },

      deleteRound: (matchId, roundId) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const filtered = m.rounds
              .filter((r) => r.id !== roundId)
              .map((r, idx) => ({ ...r, roundNumber: idx + 1 }));
            return { ...m, rounds: filtered, updatedAt: now };
          }),
        }));
      },

      undoLastRound: (matchId) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId || m.rounds.length === 0) return m;
            return {
              ...m,
              rounds: m.rounds.slice(0, -1),
              updatedAt: now,
            };
          }),
        }));
      },

      setKniffelField: (matchId, playerId, field, value) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevState = m.kniffelState ?? {};
            const prevSheet = prevState[playerId] ?? { fields: {}, extraKniffels: 0 };
            return {
              ...m,
              kniffelState: {
                ...prevState,
                [playerId]: {
                  ...prevSheet,
                  fields: {
                    ...prevSheet.fields,
                    [field]: value,
                  },
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      setKniffelExtraCount: (matchId, playerId, count) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevState = m.kniffelState ?? {};
            const prevSheet = prevState[playerId] ?? { fields: {}, extraKniffels: 0 };
            return {
              ...m,
              kniffelState: {
                ...prevState,
                [playerId]: {
                  ...prevSheet,
                  extraKniffels: Math.max(0, count),
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      toggleQwixxNumber: (matchId, playerId, color, num) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevState = m.qwixxState ?? {};
            const prevSheet = prevState[playerId] ?? emptyQwixxSheet();
            const curRow = prevSheet.rows[color] ?? [];
            const exists = curRow.includes(num);
            const nextRow = exists ? curRow.filter((n) => n !== num) : [...curRow, num];
            return {
              ...m,
              qwixxState: {
                ...prevState,
                [playerId]: {
                  ...prevSheet,
                  rows: { ...prevSheet.rows, [color]: nextRow },
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      toggleQwixxLock: (matchId, playerId, color) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevState = m.qwixxState ?? {};
            const prevSheet = prevState[playerId] ?? emptyQwixxSheet();
            return {
              ...m,
              qwixxState: {
                ...prevState,
                [playerId]: {
                  ...prevSheet,
                  locks: { ...prevSheet.locks, [color]: !prevSheet.locks[color] },
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      setQwixxMisses: (matchId, playerId, misses) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevState = m.qwixxState ?? {};
            const prevSheet = prevState[playerId] ?? emptyQwixxSheet();
            return {
              ...m,
              qwixxState: {
                ...prevState,
                [playerId]: {
                  ...prevSheet,
                  misses: Math.max(0, Math.min(4, misses)),
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      setSevenWondersField: (matchId, playerId, field, value) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevState = m.sevenWondersState ?? {};
            const prevSheet = prevState[playerId] ?? emptySevenWondersSheet();
            return {
              ...m,
              sevenWondersState: {
                ...prevState,
                [playerId]: {
                  ...prevSheet,
                  [field]: field.startsWith('science') ? Math.max(0, value) : value,
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      setCategoryScore: (matchId, categoryId, playerId, value) => {
        const now = new Date().toISOString();
        set((s) => ({
          matches: s.matches.map((m) => {
            if (m.id !== matchId) return m;
            const prevScores = m.categoryScores ?? {};
            const prevCat = prevScores[categoryId] ?? {};
            return {
              ...m,
              categoryScores: {
                ...prevScores,
                [categoryId]: {
                  ...prevCat,
                  [playerId]: value,
                },
              },
              updatedAt: now,
            };
          }),
        }));
      },

      setTheme: (theme) => set({ theme }),
      setDesignStyle: (designStyle) => set({ designStyle }),
      setWakeLockEnabled: (wakeLockEnabled) => set({ wakeLockEnabled }),
      setKeypadMode: (keypadMode) => set({ keypadMode }),
      applySettings: (settings) =>
        set((s) => ({
          theme: settings.theme ?? s.theme,
          designStyle: settings.designStyle ?? s.designStyle,
          wakeLockEnabled:
            typeof settings.wakeLockEnabled === 'boolean'
              ? settings.wakeLockEnabled
              : s.wakeLockEnabled,
          keypadMode: settings.keypadMode ?? s.keypadMode,
        })),

      exportBackup: () => {
        const state = get();
        return {
          version: 1,
          exportedAt: new Date().toISOString(),
          players: state.players,
          playerGroups: state.playerGroups,
          matches: state.matches,
          customTemplates: state.customTemplates,
          settings: {
            theme: state.theme,
            designStyle: state.designStyle,
            wakeLockEnabled: state.wakeLockEnabled,
            keypadMode: state.keypadMode,
          },
        };
      },

      importBackup: (data, mode = 'merge') => {
        if (!data || !Array.isArray(data.matches) || !Array.isArray(data.players)) {
          throw new Error('Ungültiges Backup-Format');
        }
        const settingsPatch: Partial<UserSettings> = {};
        if (data.settings?.theme) settingsPatch.theme = data.settings.theme;
        if (data.settings?.designStyle) settingsPatch.designStyle = data.settings.designStyle;
        if (typeof data.settings?.wakeLockEnabled === 'boolean') {
          settingsPatch.wakeLockEnabled = data.settings.wakeLockEnabled;
        }
        if (data.settings?.keypadMode) settingsPatch.keypadMode = data.settings.keypadMode;
        if (mode === 'replace') {
          set((s) => ({
            players: data.players,
            playerGroups: Array.isArray(data.playerGroups) ? data.playerGroups : [],
            matches: data.matches,
            customTemplates: Array.isArray(data.customTemplates) ? data.customTemplates : [],
            theme: settingsPatch.theme ?? s.theme,
            designStyle: settingsPatch.designStyle ?? s.designStyle,
            wakeLockEnabled: settingsPatch.wakeLockEnabled ?? s.wakeLockEnabled,
            keypadMode: settingsPatch.keypadMode ?? s.keypadMode,
          }));
          return;
        }
        set((s) => {
          const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]) => {
            const map = new Map(existing.map((i) => [i.id, i]));
            for (const item of incoming) {
              map.set(item.id, item);
            }
            return Array.from(map.values());
          };
          return {
            players: mergeById(s.players, data.players),
            playerGroups: mergeById(s.playerGroups, data.playerGroups ?? []),
            matches: mergeById(s.matches, data.matches).sort(
              (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
            ),
            customTemplates: mergeById(s.customTemplates, data.customTemplates ?? []),
            theme: settingsPatch.theme ?? s.theme,
            designStyle: settingsPatch.designStyle ?? s.designStyle,
            wakeLockEnabled: settingsPatch.wakeLockEnabled ?? s.wakeLockEnabled,
            keypadMode: settingsPatch.keypadMode ?? s.keypadMode,
          };
        });
      },

      resetAllData: () => {
        set({ players: [], playerGroups: [], matches: [], customTemplates: [] });
      },
    }),
    {
      name: 'scoreblock-storage-v1',
      partialize: (state) => ({
        players: state.players,
        playerGroups: state.playerGroups,
        matches: state.matches,
        customTemplates: state.customTemplates,
        theme: state.theme,
        designStyle: state.designStyle,
        wakeLockEnabled: state.wakeLockEnabled,
        keypadMode: state.keypadMode,
      }),
    },
  ),
);
