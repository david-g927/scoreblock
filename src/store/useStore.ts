import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PLAYER_COLORS } from '../data/games';
import type {
  AppBackupData,
  CustomTemplate,
  DesignStyle,
  GameConfig,
  KniffelFieldKey,
  Match,
  MatchPlayer,
  MatchRound,
  PlayerProfile,
  ThemeMode,
  UserSettings,
} from '../types/game';

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

interface ScoreBlockStore {
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: CustomTemplate[];
  theme: ThemeMode;
  designStyle: DesignStyle;
  wakeLockEnabled: boolean;
  serverSyncStatus: 'connecting' | 'synced' | 'offline';
  setServerSyncStatus: (status: 'connecting' | 'synced' | 'offline') => void;

  // Player actions
  addPlayer: (name: string, color?: string) => PlayerProfile;
  updatePlayer: (id: string, patch: Partial<Pick<PlayerProfile, 'name' | 'color'>>) => void;
  deletePlayer: (id: string) => void;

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
  applySettings: (settings: Partial<UserSettings>) => void;
  exportBackup: () => AppBackupData;
  importBackup: (data: AppBackupData, mode?: 'merge' | 'replace') => void;
  resetAllData: () => void;
}

export const useStore = create<ScoreBlockStore>()(
  persist(
    (set, get) => ({
      players: [],
      matches: [],
      customTemplates: [],
      theme: 'system',
      designStyle: 'tabletop',
      wakeLockEnabled: true,
      serverSyncStatus: 'connecting',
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
      applySettings: (settings) =>
        set((s) => ({
          theme: settings.theme ?? s.theme,
          designStyle: settings.designStyle ?? s.designStyle,
          wakeLockEnabled:
            typeof settings.wakeLockEnabled === 'boolean'
              ? settings.wakeLockEnabled
              : s.wakeLockEnabled,
        })),

      exportBackup: () => {
        const state = get();
        return {
          version: 1,
          exportedAt: new Date().toISOString(),
          players: state.players,
          matches: state.matches,
          customTemplates: state.customTemplates,
          settings: {
            theme: state.theme,
            designStyle: state.designStyle,
            wakeLockEnabled: state.wakeLockEnabled,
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
        if (mode === 'replace') {
          set((s) => ({
            players: data.players,
            matches: data.matches,
            customTemplates: Array.isArray(data.customTemplates) ? data.customTemplates : [],
            theme: settingsPatch.theme ?? s.theme,
            designStyle: settingsPatch.designStyle ?? s.designStyle,
            wakeLockEnabled: settingsPatch.wakeLockEnabled ?? s.wakeLockEnabled,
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
            matches: mergeById(s.matches, data.matches).sort(
              (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
            ),
            customTemplates: mergeById(s.customTemplates, data.customTemplates ?? []),
            theme: settingsPatch.theme ?? s.theme,
            designStyle: settingsPatch.designStyle ?? s.designStyle,
            wakeLockEnabled: settingsPatch.wakeLockEnabled ?? s.wakeLockEnabled,
          };
        });
      },

      resetAllData: () => {
        set({ players: [], matches: [], customTemplates: [] });
      },
    }),
    {
      name: 'scoreblock-storage-v1',
      partialize: (state) => ({
        players: state.players,
        matches: state.matches,
        customTemplates: state.customTemplates,
        theme: state.theme,
        designStyle: state.designStyle,
        wakeLockEnabled: state.wakeLockEnabled,
      }),
    },
  ),
);
