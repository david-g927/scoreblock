import { Flame, Grid2x2, Keyboard, Megaphone, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CABO_CARDS } from '../../data/cardDecks';
import { calcCaboRoundScores, getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { CaboPlayerEntry, Match, MatchRound, QuickButtonDef } from '../../types/game';
import { CardTapCalculator } from '../common/CardTapCalculator';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

const CABO_QUICK_BUTTONS: QuickButtonDef[] = [
  { id: 'cm1', label: '-1', op: 'add', value: -1 },
  { id: 'c1', label: '+1', op: 'add', value: 1 },
  { id: 'c2', label: '+2', op: 'add', value: 2 },
  { id: 'c5', label: '+5', op: 'add', value: 5 },
  { id: 'c10', label: '+10', op: 'add', value: 10 },
  { id: 'c0', label: '0', op: 'set', value: 0 },
];

export function CaboTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [entries, setEntries] = useState<Record<string, CaboPlayerEntry>>({});
  const [inputMode, setInputMode] = useState<'number' | 'cards'>('number');

  const totals = getPlayerTotals(match);

  // Totals & reset counts prior to the round being edited/added
  const { prevTotals, prevResetCounts } = useMemo(() => {
    const pt: Record<string, number> = Object.fromEntries(match.players.map((p) => [p.id, 0]));
    const pr: Record<string, number> = Object.fromEntries(match.players.map((p) => [p.id, 0]));
    for (const r of match.rounds) {
      if (editingRound && r.id === editingRound.id) break;
      for (const p of match.players) {
        pt[p.id] += r.scores[p.id] ?? 0;
        if (r.meta?.cabo?.[p.id]?.resetApplied) pr[p.id] += 1;
      }
    }
    return { prevTotals: pt, prevResetCounts: pr };
  }, [match.players, match.rounds, editingRound]);

  const preview = useMemo(
    () => calcCaboRoundScores(match.players, entries, prevTotals, prevResetCounts, match.config),
    [match.players, entries, prevTotals, prevResetCounts, match.config],
  );

  const openNew = () => {
    setEditingRound(null);
    setEntries(Object.fromEntries(match.players.map((p) => [p.id, { rawPoints: 0 }])));
    setModalOpen(true);
  };

  const openEdit = (round: MatchRound) => {
    setEditingRound(round);
    setEntries(
      Object.fromEntries(
        match.players.map((p) => [
          p.id,
          round.meta?.cabo?.[p.id]
            ? { ...round.meta.cabo[p.id] }
            : { rawPoints: round.scores[p.id] ?? 0 },
        ]),
      ),
    );
    setModalOpen(true);
  };

  const setCaller = (playerId: string) => {
    setEntries((prev) => {
      const wasActive = prev[playerId]?.calledCabo;
      const next: Record<string, CaboPlayerEntry> = {};
      for (const p of match.players) {
        next[p.id] = {
          ...(prev[p.id] ?? { rawPoints: 0 }),
          calledCabo: p.id === playerId ? !wasActive : false,
        };
      }
      return next;
    });
  };

  const setKamikaze = (playerId: string) => {
    setEntries((prev) => {
      const wasActive = prev[playerId]?.kamikaze;
      const next: Record<string, CaboPlayerEntry> = {};
      for (const p of match.players) {
        next[p.id] = {
          ...(prev[p.id] ?? { rawPoints: 0 }),
          kamikaze: p.id === playerId ? !wasActive : false,
        };
      }
      return next;
    });
  };

  const handleSave = () => {
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores: preview.scores,
        meta: { ...editingRound.meta, cabo: preview.updatedEntries },
      });
    } else {
      addRound(match.id, {
        scores: preview.scores,
        meta: { cabo: preview.updatedEntries },
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="sticky left-0 z-10 w-12 bg-slate-50 px-3 py-3 text-left text-xs font-bold text-slate-400 dark:bg-slate-950">
                  R
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[90px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[90px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-teal-600 dark:text-teal-400">
                        {totals[p.id]} / {match.config.targetScore ?? 100}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {match.rounds.length === 0 ? (
                <tr>
                  <td colSpan={match.players.length + 1} className="px-4 py-10 text-center text-sm text-slate-400">
                    Noch keine Cabo-Runde eingetragen. Wenigste Punkte gewinnen!
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-teal-50/40 dark:hover:bg-teal-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const ce = r.meta?.cabo?.[p.id];
                      const delta = r.scores[p.id] ?? 0;
                      return (
                        <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                          <div className="font-bold">
                            {delta >= 0 ? `+${delta}` : delta}
                          </div>
                          <div className="mt-0.5 flex flex-wrap justify-end gap-1">
                            {ce?.calledCabo && (
                              <span className="rounded bg-teal-100 px-1 text-[10px] font-bold text-teal-800 dark:bg-teal-900/40 dark:text-teal-300">
                                Cabo
                              </span>
                            )}
                            {ce?.kamikaze && (
                              <span className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                Kamikaze
                              </span>
                            )}
                            {ce?.resetApplied && (
                              <span className="rounded bg-emerald-100 px-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                100→50
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {match.status === 'active' && (
        <button
          type="button"
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 py-3.5 text-base font-bold text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Runde {match.rounds.length + 1} eintragen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={editingRound ? `Cabo – Runde ${editingRound.roundNumber}` : `Cabo – Runde ${match.rounds.length + 1}`}
        subtitle="Handpunkte eintragen + Cabo-Ansage oder Kamikaze markieren"
        footer={
          <div className="flex gap-2">
            {editingRound && (
              <button
                type="button"
                onClick={() => {
                  deleteRound(match.id, editingRound.id);
                  setModalOpen(false);
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-slate-700"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern
            </button>
          </div>
        }
      >
        <div className="space-y-3.5">
          <div
            className="grid grid-cols-2 gap-1.5 rounded-2xl p-1"
            style={{ backgroundColor: 'var(--bg-surface-muted)' }}
          >
            <button
              type="button"
              onClick={() => setInputMode('number')}
              className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: inputMode === 'number' ? 'var(--bg-surface)' : 'transparent',
                color: inputMode === 'number' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" /> Zahl + Schnellbuttons
            </button>
            <button
              type="button"
              onClick={() => setInputMode('cards')}
              className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: inputMode === 'cards' ? 'var(--bg-surface)' : 'transparent',
                color: inputMode === 'cards' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" /> Karten antippen (0–13)
            </button>
          </div>

          {match.players.map((p) => {
            const e = entries[p.id] ?? { rawPoints: 0 };
            const res = preview.updatedEntries[p.id];
            const finalDelta = preview.scores[p.id] ?? 0;
            const nextTotal = (prevTotals[p.id] ?? 0) + finalDelta;

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar name={p.name} color={p.color} size="sm" />
                    <div>
                      <div className="font-bold">{p.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Alt: {prevTotals[p.id]} → Neu: <strong>{nextTotal}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-extrabold tabular-nums text-teal-600 dark:bg-slate-900 dark:text-teal-400">
                      {finalDelta >= 0 ? `+${finalDelta}` : finalDelta}
                    </span>
                  </div>
                </div>

                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCaller(p.id)}
                    className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      e.calledCabo
                        ? 'bg-teal-600 text-white'
                        : 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                    }`}
                  >
                    <Megaphone className="h-3.5 w-3.5" /> Cabo angesagt
                  </button>
                  <button
                    type="button"
                    onClick={() => setKamikaze(p.id)}
                    className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      e.kamikaze
                        ? 'bg-amber-500 text-white'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" /> Kamikaze (50)
                  </button>
                </div>

                {inputMode === 'cards' ? (
                  <CardTapCalculator
                    cards={CABO_CARDS}
                    columns={7}
                    currentValue={e.rawPoints}
                    hint="Tippe deine 4 Karten (0–13) an – 2×12 + 2×13 erkennt Kamikaze automatisch"
                    onChange={(sum, tappedCards) => {
                      const vals = tappedCards.map((c) => c.value).sort((a, b) => a - b);
                      const isKamikaze =
                        vals.length === 4 &&
                        vals[0] === 12 &&
                        vals[1] === 12 &&
                        vals[2] === 13 &&
                        vals[3] === 13;
                      setEntries((prev) => {
                        const next: Record<string, CaboPlayerEntry> = { ...prev };
                        if (isKamikaze) {
                          for (const pl of match.players) {
                            next[pl.id] = {
                              ...(prev[pl.id] ?? { rawPoints: 0 }),
                              kamikaze: pl.id === p.id,
                            };
                          }
                        }
                        next[p.id] = {
                          ...(next[p.id] ?? { rawPoints: 0 }),
                          rawPoints: sum,
                        };
                        return next;
                      });
                    }}
                  />
                ) : (
                  <QuickNumberInput
                    label={p.name}
                    value={e.rawPoints}
                    allowNegative={false}
                    quickButtons={CABO_QUICK_BUTTONS}
                    onChange={(val) =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...(prev[p.id] ?? { rawPoints: 0 }), rawPoints: val },
                      }))
                    }
                  />
                )}

                {res?.resetApplied && (
                  <div className="mt-2 flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                    <RotateCcw className="h-3.5 w-3.5" /> Exakt 100 erreicht → Automatisch auf 50 zurückgesetzt!
                  </div>
                )}
                {(res?.failedCallPenalty ?? 0) > 0 && (
                  <div className="mt-2 rounded-xl bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                    Cabo-Ansage fehlgeschlagen (+{res?.failedCallPenalty} Strafpunkte)
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
