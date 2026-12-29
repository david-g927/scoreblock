import { Crown, Grid2x2, Keyboard, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ROMME_CARDS } from '../../data/cardDecks';
import { getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, QuickButtonDef } from '../../types/game';
import { CardTapCalculator } from '../common/CardTapCalculator';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

const ROMME_BUTTONS: QuickButtonDef[] = [
  { id: 'rm1', label: '-1', op: 'add', value: -1 },
  { id: 'r1', label: '+1', op: 'add', value: 1 },
  { id: 'r5', label: '+5', op: 'add', value: 5 },
  { id: 'r10', label: '+10 (Bild)', op: 'add', value: 10 },
  { id: 'r11', label: '+11 (Ass)', op: 'add', value: 11 },
  { id: 'r20', label: '+20 (Joker)', op: 'add', value: 20 },
  { id: 'r0', label: '0', op: 'set', value: 0 },
];

export function RommeTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [winnerId, setWinnerId] = useState<string>('');
  const [handRomme, setHandRomme] = useState(false);
  const [rawScores, setRawScores] = useState<Record<string, number>>({});
  const [inputMode, setInputMode] = useState<'number' | 'cards'>('number');

  const totals = getPlayerTotals(match);

  const openNew = () => {
    setEditingRound(null);
    setWinnerId('');
    setHandRomme(false);
    setRawScores(Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    setEditingRound(r);
    setWinnerId(r.meta?.rommeWinnerId ?? '');
    setHandRomme(Boolean(r.meta?.rommeDoubled));
    const div = r.meta?.rommeDoubled ? 2 : 1;
    setRawScores(
      Object.fromEntries(match.players.map((p) => [p.id, Math.round((r.scores[p.id] ?? 0) / div)])),
    );
    setModalOpen(true);
  };

  const handleSave = () => {
    const scores: Record<string, number> = {};
    for (const p of match.players) {
      if (p.id === winnerId) {
        scores[p.id] = 0;
      } else {
        const base = rawScores[p.id] ?? 0;
        scores[p.id] = handRomme ? base * 2 : base;
      }
    }
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores,
        meta: { ...editingRound.meta, rommeWinnerId: winnerId || undefined, rommeDoubled: handRomme },
      });
    } else {
      addRound(match.id, {
        scores,
        meta: { rommeWinnerId: winnerId || undefined, rommeDoubled: handRomme },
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
                      <span className="text-xs font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {totals[p.id]}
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
                    Noch keine Rommé-Runde eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      <div>R{r.roundNumber}</div>
                      {r.meta?.rommeDoubled && (
                        <span className="rounded bg-amber-100 px-1 text-[9px] font-extrabold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          ×2
                        </span>
                      )}
                    </td>
                    {match.players.map((p) => (
                      <td key={p.id} className="px-3 py-2.5 text-right font-bold tabular-nums">
                        {r.meta?.rommeWinnerId === p.id && (
                          <Crown className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                        )}
                        {r.scores[p.id] ?? 0}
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Rommé-Runde {match.rounds.length + 1} eintragen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={`Rommé – Runde ${editingRound ? editingRound.roundNumber : match.rounds.length + 1}`}
        subtitle="Rundensieger (0 Pkt.), optional Hand-Rommé (×2) & Restpunkte eintragen"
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
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern
            </button>
          </div>
        }
      >
        <div className="space-y-4">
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
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" /> Karten antippen (2–Joker)
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {match.players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setWinnerId(winnerId === p.id ? '' : p.id);
                    setRawScores((prev) => ({ ...prev, [p.id]: 0 }));
                  }}
                  className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    winnerId === p.id
                      ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  {p.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setHandRomme((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition active:scale-95 ${
                handRomme
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Hand-Rommé (×2 für alle)
            </button>
          </div>

          <div className="space-y-3">
            {match.players.map((p) => {
              const isWin = p.id === winnerId;
              const raw = rawScores[p.id] ?? 0;
              const finalPts = isWin ? 0 : handRomme ? raw * 2 : raw;
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-3 ${
                    isWin
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PlayerAvatar name={p.name} color={p.color} size="sm" />
                      <span className="font-bold">{p.name}</span>
                    </div>
                    <span className="text-sm font-extrabold tabular-nums">
                      {isWin ? 'Sieger (0)' : finalPts}
                    </span>
                  </div>
                  {!isWin &&
                    (inputMode === 'cards' ? (
                      <CardTapCalculator
                        cards={ROMME_CARDS}
                        columns={7}
                        currentValue={raw}
                        hint="Tippe die übrigen Handkarten an"
                        onChange={(sum) => setRawScores((prev) => ({ ...prev, [p.id]: sum }))}
                      />
                    ) : (
                      <QuickNumberInput
                        label={p.name}
                        value={raw}
                        quickButtons={ROMME_BUTTONS}
                        onChange={(val) => setRawScores((prev) => ({ ...prev, [p.id]: val }))}
                      />
                    ))}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
