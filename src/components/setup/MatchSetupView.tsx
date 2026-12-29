import { ArrowDown, ArrowLeft, ArrowUp, BookmarkPlus, Play, Plus, SlidersHorizontal, Trash2, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_QUICK_BUTTONS, getBuiltInGame, PLAYER_COLORS } from '../../data/games';
import { useStore } from '../../store/useStore';
import type { CustomTemplate, GameConfig, MatchPlayer } from '../../types/game';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { TouchNumberInput } from '../common/TouchNumberInput';
import { useToast } from '../../store/useToast';

interface MatchSetupViewProps {
  gameId: string;
  customTemplate?: CustomTemplate;
  onBack: () => void;
  onStartMatch: (matchId: string) => void;
}

export function MatchSetupView({
  gameId,
  customTemplate,
  onBack,
  onStartMatch,
}: MatchSetupViewProps) {
  const savedPlayers = useStore((s) => s.players);
  const playerGroups = useStore((s) => s.playerGroups);
  const addPlayer = useStore((s) => s.addPlayer);
  const savePlayerGroup = useStore((s) => s.savePlayerGroup);
  const createMatch = useStore((s) => s.createMatch);
  const showToast = useToast((s) => s.show);

  const builtIn = getBuiltInGame(gameId);
  const minPlayers = builtIn?.minPlayers ?? 1;
  const maxPlayers = builtIn?.maxPlayers ?? 12;
  const defaultTitle = customTemplate?.name ?? builtIn?.name ?? 'Neues Spiel';

  const [title, setTitle] = useState(defaultTitle);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [showSaveGroup, setShowSaveGroup] = useState(false);
  const [selectedPlayers, setSelectedPlayers] = useState<MatchPlayer[]>(() => {
    const count = Math.min(savedPlayers.length, builtIn?.defaultPlayers ?? 4);
    return savedPlayers.slice(0, count).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
    }));
  });
  const [newName, setNewName] = useState('');
  const [config, setConfig] = useState<GameConfig>(() => {
    if (customTemplate) {
      return {
        winCondition: customTemplate.winCondition,
        targetScore: customTemplate.targetScore,
        quickButtons: customTemplate.quickButtons,
        showDealer: customTemplate.mode === 'rounds',
      };
    }
    return { ...(builtIn?.defaultConfig ?? { winCondition: 'highest', quickButtons: DEFAULT_QUICK_BUTTONS }) };
  });

  const toggleSavedPlayer = (pl: { id: string; name: string; color: string }) => {
    const exists = selectedPlayers.some((p) => p.id === pl.id);
    if (exists) {
      setSelectedPlayers((prev) => prev.filter((p) => p.id !== pl.id));
    } else if (selectedPlayers.length < maxPlayers) {
      setSelectedPlayers((prev) => [...prev, { id: pl.id, name: pl.name, color: pl.color }]);
    }
  };

  const handleQuickAddPlayer = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const usedColors = [...savedPlayers.map((p) => p.color), ...selectedPlayers.map((p) => p.color)];
    const color =
      PLAYER_COLORS.find((c) => !usedColors.includes(c)) ??
      PLAYER_COLORS[selectedPlayers.length % PLAYER_COLORS.length];
    const profile = addPlayer(trimmed, color);
    if (selectedPlayers.length < maxPlayers) {
      setSelectedPlayers((prev) => [...prev, { id: profile.id, name: profile.name, color: profile.color }]);
    }
    setNewName('');
  };

  const movePlayer = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= selectedPlayers.length) return;
    setSelectedPlayers((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const canStart = selectedPlayers.length >= minPlayers && selectedPlayers.length <= maxPlayers;

  const handleStart = () => {
    if (!canStart) return;
    const match = createMatch({
      gameId: customTemplate ? `custom:${customTemplate.id}` : gameId,
      title: title.trim() || defaultTitle,
      players: selectedPlayers,
      config,
      customTemplate,
    });
    onStartMatch(match.id);
  };

  const patchConfig = (patch: Partial<GameConfig>) => setConfig((c) => ({ ...c, ...patch }));

  return (
    <div className="min-h-dvh pb-28">
      <header className="sb-header-bar sticky top-0 z-30 flex items-center gap-3 px-4 py-3.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Zurück"
          className="flex h-10 w-10 items-center justify-center rounded-full transition-colors"
          style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-lg font-bold">{defaultTitle} einrichten</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {minPlayers === maxPlayers
              ? `${minPlayers} Spieler`
              : `${minPlayers}–${maxPlayers} Spieler`}
          </p>
        </div>
      </header>

      <div className="space-y-5 p-4">
        {/* Match Title */}
        <section className="sb-surface p-4">
          <label
            htmlFor="match-title-input"
            className="mb-1.5 block text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Partiename (optional)
          </label>
          <input
            id="match-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={defaultTitle}
            className="sb-input w-full px-3.5 py-2.5 text-sm font-semibold"
          />
        </section>

        {/* Players Section */}
        <section className="sb-surface space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Spieler ({selectedPlayers.length}/{maxPlayers})
            </h2>
            {selectedPlayers.length < minPlayers && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                Mind. {minPlayers} nötig
              </span>
            )}
          </div>

          {/* Quick-add new player */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleQuickAddPlayer();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              aria-label="Neuen Spieler hinzufügen"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Neuen Spieler hinzufügen…"
              className="sb-input flex-1 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="sb-btn-primary flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Hinzufügen</span>
            </button>
          </form>

          {/* Saved Player Groups (1-Tap Load) */}
          {playerGroups.length > 0 && (
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <Users className="h-3.5 w-3.5" aria-hidden="true" /> Gespeicherte Spielgruppen:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {playerGroups.map((grp) => {
                  const members = grp.playerIds
                    .map((id) => savedPlayers.find((p) => p.id === id))
                    .filter((p): p is NonNullable<typeof p> => Boolean(p))
                    .slice(0, maxPlayers);
                  if (members.length === 0) return null;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlayers(
                          members.map((m) => ({ id: m.id, name: m.name, color: m.color })),
                        );
                        showToast(`Gruppe „${grp.name}“ geladen (${members.length} Spieler)`);
                      }}
                      className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {grp.name} ({members.length})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Saved player chips */}
          {savedPlayers.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                Gespeicherte Spieler antippen:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {savedPlayers.map((pl) => {
                  const active = selectedPlayers.some((p) => p.id === pl.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => toggleSavedPlayer(pl)}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: pl.color }}
                      />
                      {pl.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selected seating order */}
          {selectedPlayers.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sitzreihenfolge (1. = erster Geber):
                </p>
                {selectedPlayers.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setShowSaveGroup((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-bold"
                    style={{ color: 'var(--accent-soft-text)' }}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" /> Als Gruppe speichern
                  </button>
                )}
              </div>
              {showSaveGroup && (
                <div className="flex gap-1.5 pb-1">
                  <input
                    type="text"
                    value={groupNameInput}
                    onChange={(e) => setGroupNameInput(e.target.value)}
                    placeholder="Gruppenname (z.B. Familie, WG)…"
                    className="sb-input flex-1 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!groupNameInput.trim()}
                    onClick={() => {
                      savePlayerGroup({
                        name: groupNameInput.trim(),
                        playerIds: selectedPlayers.map((p) => p.id),
                      });
                      showToast(`Spielgruppe „${groupNameInput.trim()}“ gespeichert!`);
                      setGroupNameInput('');
                      setShowSaveGroup(false);
                    }}
                    className="sb-btn-primary px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                  >
                    Speichern
                  </button>
                </div>
              )}
              {selectedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 text-xs font-bold text-slate-400">{idx + 1}.</span>
                    <PlayerAvatar name={p.name} color={p.color} size="sm" />
                    <span className="text-sm font-semibold">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, -1)}
                      disabled={idx === 0}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, 1)}
                      disabled={idx === selectedPlayers.length - 1}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPlayers((prev) => prev.filter((item) => item.id !== p.id))
                      }
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedPlayers.length === 0 && savedPlayers.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800">
              Gib oben die ersten Spielernamen ein – sie werden automatisch für zukünftige Partien gespeichert.
            </div>
          )}
        </section>

        {/* Game-Specific House Rules */}
        <section className="sb-surface space-y-3 p-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Regeln & Einstellungen
            </h2>
          </div>

          {/* General / Rommé / Custom Round Win Condition */}
          {(gameId === 'general' || gameId === 'romme' || customTemplate) && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => patchConfig({ winCondition: 'highest' })}
                className={`rounded-xl border p-2.5 text-xs font-bold transition ${
                  config.winCondition === 'highest'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                }`}
              >
                Höchste Punkte gewinnen
              </button>
              <button
                type="button"
                onClick={() => patchConfig({ winCondition: 'lowest' })}
                className={`rounded-xl border p-2.5 text-xs font-bold transition ${
                  config.winCondition === 'lowest'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                }`}
              >
                Niedrigste Punkte gewinnen
              </button>
            </div>
          )}

          {/* Target score for applicable games */}
          {(['general', 'flip7', 'cabo', 'skyjo', 'uno', 'romme', 'skipbo', 'sechsnimmt'].includes(gameId) ||
            customTemplate?.mode === 'rounds') && (
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm text-slate-700 dark:text-slate-300">
                Zielpunktzahl / Spielende ab
              </label>
              <TouchNumberInput
                label="Zielpunktzahl"
                align="right"
                value={config.targetScore ?? null}
                placeholder="Kein Limit"
                onChange={(n) =>
                  patchConfig({
                    targetScore: n && n > 0 ? n : undefined,
                  })
                }
                className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-bold tabular-nums outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          {/* Flip 7 */}
          {gameId === 'flip7' && (
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm text-slate-700 dark:text-slate-300">
                Flip-7-Bonus (7 verschiedene Zahlen)
              </label>
              <TouchNumberInput
                label="Flip-7-Bonus"
                align="right"
                showZero
                value={config.flip7Bonus ?? 15}
                onChange={(n) => patchConfig({ flip7Bonus: n ?? 0 })}
                className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          {/* Cabo */}
          {gameId === 'cabo' && (
            <div className="space-y-2.5">
              <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
                <span>100 → 50 Reset bei genau 100 Punkten</span>
                <input
                  type="checkbox"
                  checked={config.caboReset100 !== false}
                  onChange={(e) => patchConfig({ caboReset100: e.target.checked })}
                  className="h-5 w-5 accent-indigo-600"
                />
              </label>
              {config.caboReset100 !== false && (
                <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
                  <span>Reset nur 1× pro Spieler erlauben</span>
                  <input
                    type="checkbox"
                    checked={Boolean(config.caboResetOnce)}
                    onChange={(e) => patchConfig({ caboResetOnce: e.target.checked })}
                    className="h-5 w-5 accent-indigo-600"
                  />
                </label>
              )}
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm text-slate-700 dark:text-slate-300">
                  Strafe bei falscher Cabo-Ansage
                </label>
                <TouchNumberInput
                  label="Strafe bei falscher Cabo-Ansage"
                  align="right"
                  showZero
                  value={config.caboFailedPenalty ?? 10}
                  onChange={(n) => patchConfig({ caboFailedPenalty: n ?? 0 })}
                  className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {/* Wizard */}
          {gameId === 'wizard' && (
            <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
              <span>Plus/Minus-Regel (Ansagen-Summe ≠ Stiche)</span>
              <input
                type="checkbox"
                checked={config.wizardForbidExactSum !== false}
                onChange={(e) => patchConfig({ wizardForbidExactSum: e.target.checked })}
                className="h-5 w-5 accent-indigo-600"
              />
            </label>
          )}

          {/* Kniffel */}
          {gameId === 'kniffel' && (
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm text-slate-700 dark:text-slate-300">
                Bonus pro weiterem Kniffel
              </label>
              <select
                value={config.kniffelBonusValue ?? 100}
                onChange={(e) => patchConfig({ kniffelBonusValue: Number(e.target.value) })}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-950"
              >
                <option value={100}>+100 Pkt.</option>
                <option value={50}>+50 Pkt.</option>
                <option value={0}>Kein Bonus</option>
              </select>
            </div>
          )}

          {/* Skyjo */}
          {gameId === 'skyjo' && (
            <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
              <span>Automatischer Hinweis für ×2 Aufdecker-Regel</span>
              <input
                type="checkbox"
                checked={config.skyjoDoublePenalty !== false}
                onChange={(e) => patchConfig({ skyjoDoublePenalty: e.target.checked })}
                className="h-5 w-5 accent-indigo-600"
              />
            </label>
          )}

          {/* Phase 10 */}
          {gameId === 'phase10' && (
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm text-slate-700 dark:text-slate-300">Anzahl Phasen</label>
              <TouchNumberInput
                label="Anzahl Phasen"
                align="right"
                min={1}
                max={10}
                showZero
                value={config.phase10TotalPhases ?? 10}
                onChange={(n) =>
                  patchConfig({
                    phase10TotalPhases: Math.min(10, Math.max(1, n || 10)),
                  })
                }
                className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          {/* UNO */}
          {gameId === 'uno' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  patchConfig({ unoScoringMode: 'winner_gains', winCondition: 'highest' })
                }
                className={`rounded-xl border p-2.5 text-xs font-bold transition ${
                  config.unoScoringMode !== 'losers_get_points'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                }`}
              >
                Sieger sammelt Punkte (Hoch gewinnt)
              </button>
              <button
                type="button"
                onClick={() =>
                  patchConfig({ unoScoringMode: 'losers_get_points', winCondition: 'lowest' })
                }
                className={`rounded-xl border p-2.5 text-xs font-bold transition ${
                  config.unoScoringMode === 'losers_get_points'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                }`}
              >
                Verlierer kriegen Handpunkte (Niedrig gewinnt)
              </button>
            </div>
          )}

          {/* Doppelkopf */}
          {gameId === 'doppelkopf' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => patchConfig({ dokoScoringMode: 'zero_sum' })}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition ${
                    config.dokoScoringMode !== 'winners_only'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  Nullsumme (+ / −)
                </button>
                <button
                  type="button"
                  onClick={() => patchConfig({ dokoScoringMode: 'winners_only' })}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition ${
                    config.dokoScoringMode === 'winners_only'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  Nur Pluspunkte für Gewinner
                </button>
              </div>
              <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
                <span>Bockrunden-Zähler aktivieren</span>
                <input
                  type="checkbox"
                  checked={config.dokoTrackBock !== false}
                  onChange={(e) => patchConfig({ dokoTrackBock: e.target.checked })}
                  className="h-5 w-5 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* Skip-Bo */}
          {gameId === 'skipbo' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">Sieg-Bonus</label>
                <TouchNumberInput
                  label="Skip-Bo Sieg-Bonus"
                  align="right"
                  showZero
                  value={config.skipboWinBonus ?? 25}
                  onChange={(n) => patchConfig({ skipboWinBonus: n ?? 0 })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-bold dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Pkt. pro Gegnerkarte</label>
                <TouchNumberInput
                  label="Skip-Bo Punkte pro Gegnerkarte"
                  align="right"
                  showZero
                  value={config.skipboCardPoints ?? 5}
                  onChange={(n) => patchConfig({ skipboCardPoints: n ?? 0 })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-bold dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {/* 31 / Blitz */}
          {gameId === 'blitz31' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm text-slate-700 dark:text-slate-300">Start-Leben</label>
                <div className="flex items-center gap-2">
                  {[2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => patchConfig({ blitzStartLives: n })}
                      className={`h-9 w-9 rounded-xl text-sm font-bold ${
                        (config.blitzStartLives ?? 3) === n
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
                <span>„Schwimmen“ (extra Chance bei 0 Leben)</span>
                <input
                  type="checkbox"
                  checked={config.blitzHasSchwimmen !== false}
                  onChange={(e) => patchConfig({ blitzHasSchwimmen: e.target.checked })}
                  className="h-5 w-5 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* Dealer indicator toggle */}
          {!['kniffel', 'qwixx', 'sevenwonders'].includes(gameId) &&
            customTemplate?.mode !== 'categories' && (
            <label className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
              <span>Geber-Anzeige einblenden</span>
              <input
                type="checkbox"
                checked={config.showDealer !== false}
                onChange={(e) => patchConfig({ showDealer: e.target.checked })}
                className="h-5 w-5 accent-indigo-600"
              />
            </label>
          )}
        </section>
      </div>

      {/* Fixed Bottom Start Button */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t p-4 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-nav)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto max-w-4xl">
          <button
            type="button"
            disabled={!canStart}
            onClick={handleStart}
            className="sb-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-base font-bold shadow-md disabled:opacity-40"
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            Partie starten ({selectedPlayers.length} Spieler)
          </button>
        </div>
      </div>
    </div>
  );
}

export function QuickAddPlaceholderIcon() {
  return <Plus className="h-4 w-4" />;
}
