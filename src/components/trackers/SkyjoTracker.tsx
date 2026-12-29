import { AlertCircle, Eye, Grid2x2, Keyboard, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SKYJO_CARDS } from '../../data/cardDecks';
import {
  calcSkyjoRoundScores,
  getPlayerTotals,
  shouldSkyjoDoubleOpener,
} from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, QuickButtonDef, SkyjoPlayerEntry } from '../../types/game';
import { CardTapCalculator } from '../common/CardTapCalculator';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

const SKYJO_BUTTONS: QuickButtonDef[] = [
  { id: 's_m2', label: '-2', op: 'add', value: -2 },
  { id: 's_m1', label: '-1', op: 'add', value: -1 },
  { id: 's_p1', label: '+1', op: 'add', value: 1 },
  { id: 's_p2', label: '+2', op: 'add', value: 2 },
  { id: 's_p5', label: '+5', op: 'add', value: 5 },
  { id: 's_p10', label: '+10', op: 'add', value: 10 },
  { id: 's_0', label: '0', op: 'set', value: 0 },
];

export function SkyjoTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [entries, setEntries] = useState<Record<string, SkyjoPlayerEntry>>({});
  const [inputMode, setInputMode] = useState<'number' | 'cards'>('number');

  const totals = getPlayerTotals(match);

  const openNew = () => {
    setEditingRound(null);
    setEntries(Object.fromEntries(match.players.map((p) => [p.id, { rawPoints: 0 }])));
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    setEditingRound(r);
    setEntries(
      Object.fromEntries(
        match.players.map((p) => [
          p.id,
          r.meta?.skyjo?.[p.id] ? { ...r.meta.skyjo[p.id] } : { rawPoints: r.scores[p.id] ?? 0 },
        ]),
      ),
    );
    setModalOpen(true);
  };

  const opener = match.players.find((p) => entries[p.id]?.isOpener);
  const suggestDouble = useMemo(
    () =>
      match.config.skyjoDoublePenalty !== false && shouldSkyjoDoubleOpener(match.players, entries),
    [match.config.skyjoDoublePenalty, match.players, entries],
  );
  const previewScores = useMemo(
    () => calcSkyjoRoundScores(match.players, entries),
    [match.players, entries],
  );

  const toggleOpener = (playerId: string) => {
    setEntries((prev) => {
      const wasOpener = prev[playerId]?.isOpener;
      const next: Record<string, SkyjoPlayerEntry> = {};
      for (const p of match.players) {
        next[p.id] = {
          ...(prev[p.id] ?? { rawPoints: 0 }),
          isOpener: p.id === playerId ? !wasOpener : false,
        };
      }
      return next;
    });
  };

  const handleSave = () => {
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores: previewScores,
        meta: { ...editingRound.meta, skyjo: entries },
      });
    } else {
      addRound(match.id, {
        scores: previewScores,
        meta: { skyjo: entries },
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
                  <th key={p.id} className="min-w-[88px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[90px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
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
                    Noch keine Skyjo-Runde eingetragen. Niedrigste Punktzahl gewinnt!
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-sky-50/40 dark:hover:bg-sky-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const se = r.meta?.skyjo?.[p.id];
                      const pts = r.scores[p.id] ?? 0;
                      return (
                        <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                          <div className={`font-bold ${pts < 0 ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                            {pts > 0 ? `+${pts}` : pts}
                          </div>
                          {(se?.isOpener || se?.doubled) && (
                            <div className="mt-0.5 flex justify-end gap-1">
                              {se.isOpener && (
                                <span className="rounded bg-sky-100 px-1 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                                  1.
                                </span>
                              )}
                              {se.doubled && (
                                <span className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                  ×2
                                </span>
                              )}
                            </div>
                          )}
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-600/20 transition hover:bg-sky-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Runde {match.rounds.length + 1} eintragen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={editingRound ? `Skyjo – Runde ${editingRound.roundNumber}` : `Skyjo – Runde ${match.rounds.length + 1}`}
        subtitle="Rundenpunkte eingeben, Aufdecker markieren & bei Bedarf ×2 verdoppeln"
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
              className="flex-1 rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern
            </button>
          </div>
        }
      >
        <div className="space-y-3.5">
          {/* Input Mode Switcher: Numbers vs. Tap All Skyjo Cards */}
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
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" /> Karten antippen (−2 bis 12)
            </button>
          </div>

          {suggestDouble && opener && !entries[opener.id]?.doubled && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  {opener.name} hat nicht die niedrigsten Punkte → ×2-Strafe fällig!
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEntries((prev) => ({
                    ...prev,
                    [opener.id]: { ...(prev[opener.id] ?? { rawPoints: 0 }), doubled: true },
                  }))
                }
                className="shrink-0 rounded-xl bg-amber-500 px-3 py-1.5 font-extrabold text-white"
              >
                ×2 anwenden
              </button>
            </div>
          )}

          {match.players.map((p) => {
            const e = entries[p.id] ?? { rawPoints: 0 };
            const finalPts = previewScores[p.id] ?? 0;

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar name={p.name} color={p.color} size="sm" />
                    <span className="font-bold">{p.name}</span>
                  </div>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-extrabold tabular-nums text-sky-600 dark:bg-slate-900 dark:text-sky-400">
                    {finalPts > 0 ? `+${finalPts}` : finalPts}
                  </span>
                </div>

                <div className="mb-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleOpener(p.id)}
                    className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      e.isOpener
                        ? 'bg-sky-600 text-white'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" /> Zuerst aufgedeckt
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...(prev[p.id] ?? { rawPoints: 0 }), doubled: !e.doubled },
                      }))
                    }
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                      e.doubled
                        ? 'bg-amber-500 text-white'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                    }`}
                  >
                    ×2 verdoppeln
                  </button>
                </div>

                {inputMode === 'cards' ? (
                  <CardTapCalculator
                    cards={SKYJO_CARDS}
                    columns={5}
                    currentValue={e.rawPoints}
                    hint="Tippe jede Karte auf dem Tisch an (−2 bis 12)"
                    onChange={(sum) =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...(prev[p.id] ?? { rawPoints: 0 }), rawPoints: sum },
                      }))
                    }
                  />
                ) : (
                  <QuickNumberInput
                    label={p.name}
                    value={e.rawPoints}
                    quickButtons={SKYJO_BUTTONS}
                    onChange={(val) =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...(prev[p.id] ?? { rawPoints: 0 }), rawPoints: val },
                      }))
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
