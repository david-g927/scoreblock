import { Crown, Grid2x2, Keyboard, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { UNO_CARDS } from '../../data/cardDecks';
import { getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, QuickButtonDef } from '../../types/game';
import { CardTapCalculator } from '../common/CardTapCalculator';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

const UNO_QUICK_BUTTONS: QuickButtonDef[] = [
  { id: 'um1', label: '-1', op: 'add', value: -1 },
  { id: 'u1', label: '+1', op: 'add', value: 1 },
  { id: 'u5', label: '+5', op: 'add', value: 5 },
  { id: 'u20', label: '+20 (Aktion)', op: 'add', value: 20 },
  { id: 'u50', label: '+50 (Farbwahl/+4)', op: 'add', value: 50 },
  { id: 'u0', label: '0', op: 'set', value: 0 },
];

export function UnoTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [winnerId, setWinnerId] = useState<string>(match.players[0]?.id ?? '');
  const [handPoints, setHandPoints] = useState<Record<string, number>>({});
  const [inputMode, setInputMode] = useState<'number' | 'cards'>('number');

  const mode = match.config.unoScoringMode ?? 'winner_gains';
  const totals = getPlayerTotals(match);

  const openNew = () => {
    setEditingRound(null);
    setWinnerId(match.players[0]?.id ?? '');
    setHandPoints(Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    setEditingRound(r);
    setWinnerId(r.meta?.unoWinnerId ?? match.players[0]?.id ?? '');
    setHandPoints(Object.fromEntries(match.players.map((p) => [p.id, r.scores[p.id] ?? 0])));
    setModalOpen(true);
  };

  const totalLoserPoints = match.players
    .filter((p) => p.id !== winnerId)
    .reduce((sum, p) => sum + Math.max(0, handPoints[p.id] ?? 0), 0);

  const handleSave = () => {
    const scores: Record<string, number> = {};
    if (mode === 'winner_gains') {
      for (const p of match.players) {
        scores[p.id] = p.id === winnerId ? totalLoserPoints : 0;
      }
    } else {
      for (const p of match.players) {
        scores[p.id] = p.id === winnerId ? 0 : Math.max(0, handPoints[p.id] ?? 0);
      }
    }
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores,
        meta: { ...editingRound.meta, unoWinnerId: winnerId },
      });
    } else {
      addRound(match.id, {
        scores,
        meta: { unoWinnerId: winnerId },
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
                      <span className="text-xs font-extrabold tabular-nums text-red-600 dark:text-red-400">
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
                    Noch keine UNO-Runde eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-red-50/40 dark:hover:bg-red-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => (
                      <td key={p.id} className="px-3 py-2.5 text-right font-bold tabular-nums">
                        {r.meta?.unoWinnerId === p.id && (
                          <Crown className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                        )}
                        +{r.scores[p.id] ?? 0}
                      </td>
                    ))}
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-600 py-3.5 text-base font-bold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          UNO-Runde {match.rounds.length + 1} werten
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={`UNO – Runde ${editingRound ? editingRound.roundNumber : match.rounds.length + 1}`}
        subtitle={
          mode === 'winner_gains'
            ? 'Rundensieger wählen – gegnerische Handkarten werden addiert'
            : 'Rundensieger wählen – Verlierer erhalten ihre Handpunkte'
        }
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
              className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern {mode === 'winner_gains' ? `(+${totalLoserPoints})` : ''}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              Wer hat die Runde gewonnen? (0 Karten)
            </label>
            <div className="flex flex-wrap gap-2">
              {match.players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setWinnerId(p.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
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

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase text-slate-500">
                Übrige Handkarten der anderen Spieler
              </label>
            </div>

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
                <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" /> Karten antippen (0–+4)
              </button>
            </div>

            {match.players
              .filter((p) => p.id !== winnerId)
              .map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PlayerAvatar name={p.name} color={p.color} size="sm" />
                      <span className="font-bold">{p.name}</span>
                    </div>
                    <span className="font-score text-sm font-bold">
                      +{handPoints[p.id] ?? 0}
                    </span>
                  </div>

                  {inputMode === 'cards' ? (
                    <CardTapCalculator
                      cards={UNO_CARDS}
                      columns={5}
                      currentValue={handPoints[p.id] ?? 0}
                      hint="Tippe die übrigen UNO-Karten an"
                      onChange={(sum) => setHandPoints((prev) => ({ ...prev, [p.id]: sum }))}
                    />
                  ) : (
                    <QuickNumberInput
                      label={p.name}
                      value={handPoints[p.id] ?? 0}
                      allowNegative={false}
                      quickButtons={UNO_QUICK_BUTTONS}
                      onChange={(val) => setHandPoints((prev) => ({ ...prev, [p.id]: val }))}
                    />
                  )}
                </div>
              ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
