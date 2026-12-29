import { Crown, Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { calcSkipBoRoundScores, getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound } from '../../types/game';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { TouchNumberInput } from '../common/TouchNumberInput';

export function SkipBoTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [winnerId, setWinnerId] = useState(match.players[0]?.id ?? '');
  const [remainingCards, setRemainingCards] = useState<Record<string, number>>({});

  const winBonus = match.config.skipboWinBonus ?? 25;
  const cardPts = match.config.skipboCardPoints ?? 5;
  const totals = getPlayerTotals(match);

  const openNew = () => {
    setEditingRound(null);
    setWinnerId(match.players[0]?.id ?? '');
    setRemainingCards(Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    setEditingRound(r);
    setWinnerId(r.meta?.skipboWinnerId ?? match.players[0]?.id ?? '');
    setRemainingCards(
      r.meta?.skipboRemainingCards ?? Object.fromEntries(match.players.map((p) => [p.id, 0])),
    );
    setModalOpen(true);
  };

  const previewScores = calcSkipBoRoundScores(
    match.players,
    winnerId,
    remainingCards,
    winBonus,
    cardPts,
  );
  const winnerGain = previewScores[winnerId] ?? winBonus;

  const handleSave = () => {
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores: previewScores,
        meta: {
          ...editingRound.meta,
          skipboWinnerId: winnerId,
          skipboRemainingCards: remainingCards,
        },
      });
    } else {
      addRound(match.id, {
        scores: previewScores,
        meta: {
          skipboWinnerId: winnerId,
          skipboRemainingCards: remainingCards,
        },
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
                      <span className="max-w-[88px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-blue-600 dark:text-blue-400">
                        {totals[p.id]} {match.config.targetScore ? `/ ${match.config.targetScore}` : ''}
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
                    Noch keine Skip-Bo-Runde eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-blue-50/40 dark:hover:bg-blue-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const val = r.scores[p.id] ?? 0;
                      return (
                        <td key={p.id} className="px-3 py-2.5 text-right font-bold tabular-nums">
                          {val > 0 ? (
                            <span className="text-blue-600 dark:text-blue-400">+{val}</span>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-600">0</span>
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Runde {match.rounds.length + 1} werten
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Skip-Bo – Runde ${editingRound ? editingRound.roundNumber : match.rounds.length + 1}`}
        subtitle={`Sieger erhält +${winBonus} sowie +${cardPts} pro gegnerischer Stock-Karte`}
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
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white"
            >
              +{winnerGain} Punkte gutschreiben
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              Wer hat seinen Stock geleert?
            </label>
            <div className="flex flex-wrap gap-2">
              {match.players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setWinnerId(p.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    winnerId === p.id
                      ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <Crown className={`h-3.5 w-3.5 ${winnerId === p.id ? 'text-amber-500' : 'text-slate-300'}`} />
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase text-slate-500">
              Übrige Stock-Karten der Gegner
            </label>
            {match.players
              .filter((p) => p.id !== winnerId)
              .map((p) => {
                const count = remainingCards[p.id] ?? 0;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-center gap-2">
                      <PlayerAvatar name={p.name} color={p.color} size="sm" />
                      <div>
                        <div className="text-sm font-bold">{p.name}</div>
                        <div className="text-[11px] text-slate-400">= +{count * cardPts} Pkt.</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRemainingCards((prev) => ({
                            ...prev,
                            [p.id]: Math.max(0, (prev[p.id] ?? 0) - 1),
                          }))
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 font-bold dark:bg-slate-800"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <TouchNumberInput
                        label={`${p.name} – Stock-Karten`}
                        min={0}
                        showZero
                        align="center"
                        value={count}
                        onChange={(n) =>
                          setRemainingCards((prev) => ({
                            ...prev,
                            [p.id]: Math.max(0, n ?? 0),
                          }))
                        }
                        className="h-9 w-14 rounded-xl border border-slate-200 bg-white text-center text-sm font-extrabold tabular-nums dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setRemainingCards((prev) => ({
                            ...prev,
                            [p.id]: (prev[p.id] ?? 0) + 1,
                          }))
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 font-bold dark:bg-slate-800"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
