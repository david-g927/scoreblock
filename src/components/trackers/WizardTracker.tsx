import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  calcWizardPlayerScore,
  getPlayerTotals,
  getWizardMaxRounds,
} from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, WizardPlayerEntry } from '../../types/game';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';

export function WizardTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [phase, setPhase] = useState<'bids' | 'tricks'>('bids');
  const [entries, setEntries] = useState<Record<string, WizardPlayerEntry>>({});

  const maxRounds = getWizardMaxRounds(match.players.length);
  const totals = getPlayerTotals(match);
  const forbidExact = match.config.wizardForbidExactSum !== false;

  const activeRoundNumber = editingRound ? editingRound.roundNumber : match.rounds.length + 1;
  const cardsInRound = activeRoundNumber;

  const openNew = () => {
    setEditingRound(null);
    setEntries(Object.fromEntries(match.players.map((p) => [p.id, { bid: 0, tricks: 0 }])));
    setPhase('bids');
    setModalOpen(true);
  };

  const openEdit = (round: MatchRound) => {
    setEditingRound(round);
    setEntries(
      Object.fromEntries(
        match.players.map((p) => [
          p.id,
          round.meta?.wizard?.[p.id] ? { ...round.meta.wizard[p.id] } : { bid: 0, tricks: 0 },
        ]),
      ),
    );
    setPhase('tricks');
    setModalOpen(true);
  };

  const totalBids = match.players.reduce((s, p) => s + (entries[p.id]?.bid ?? 0), 0);
  const totalTricks = match.players.reduce((s, p) => s + (entries[p.id]?.tricks ?? 0), 0);
  const bidRuleViolated = forbidExact && totalBids === cardsInRound;
  const tricksExact = totalTricks === cardsInRound;

  const handleSave = () => {
    const scores: Record<string, number> = {};
    for (const p of match.players) {
      scores[p.id] = calcWizardPlayerScore(entries[p.id] ?? { bid: 0, tricks: 0 });
    }
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores,
        meta: { ...editingRound.meta, wizard: entries },
      });
    } else {
      addRound(match.id, {
        scores,
        meta: { wizard: entries },
      });
    }
    setModalOpen(false);
  };

  const quickRange = Array.from({ length: Math.min(cardsInRound + 1, 10) }, (_, i) => i);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>
          Runde {match.rounds.length} von {maxRounds}
        </span>
        <span>{forbidExact ? 'Plus/Minus-Regel aktiv' : 'Alle Ansagen erlaubt'}</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="sticky left-0 z-10 w-12 bg-slate-50 px-3 py-3 text-left text-xs font-bold text-slate-400 dark:bg-slate-950">
                  K
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[92px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[90px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-indigo-600 dark:text-indigo-400">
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
                    Starte Runde 1 (1 Karte pro Spieler).
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      {r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const w = r.meta?.wizard?.[p.id];
                      const pts = r.scores[p.id] ?? 0;
                      return (
                        <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                          <div
                            className={`font-bold ${
                              pts > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {pts > 0 ? `+${pts}` : pts}
                          </div>
                          {w && (
                            <div className="text-[11px] text-slate-400">
                              {w.bid} / {w.tricks}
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

      {match.status === 'active' && match.rounds.length < maxRounds && (
        <button
          type="button"
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Runde {match.rounds.length + 1} ({match.rounds.length + 1}{' '}
          {match.rounds.length + 1 === 1 ? 'Karte' : 'Karten'})
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={`Wizard – Runde ${activeRoundNumber} (${cardsInRound} ${cardsInRound === 1 ? 'Karte' : 'Karten'})`}
        subtitle={phase === 'bids' ? 'Schritt 1/2: Ansagen eintragen' : 'Schritt 2/2: Gemachte Stiche eintragen'}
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
            {phase === 'bids' ? (
              <>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-slate-700"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  disabled={bidRuleViolated}
                  onClick={() => setPhase('tricks')}
                  className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-40"
                >
                  Weiter zu Stichen →
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setPhase('bids')}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-slate-700"
                >
                  ← Ansagen
                </button>
                <button
                  type="button"
                  disabled={!tricksExact}
                  onClick={handleSave}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-40"
                >
                  Runde werten
                </button>
              </>
            )}
          </div>
        }
      >
        {/* Phase Stepper Banner */}
        <div className="mb-4 flex items-center justify-between rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs font-bold dark:bg-slate-800">
          {phase === 'bids' ? (
            <>
              <span>Summe Ansagen: {totalBids} / {cardsInRound}</span>
              {bidRuleViolated ? (
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-4 w-4" /> Darf nicht = {cardsInRound} sein!
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Gültig
                </span>
              )}
            </>
          ) : (
            <>
              <span>Summe Stiche: {totalTricks} / {cardsInRound}</span>
              {tricksExact ? (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Exakt!
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" /> Noch {cardsInRound - totalTricks} offen
                </span>
              )}
            </>
          )}
        </div>

        <div className="space-y-3">
          {match.players.map((p) => {
            const e = entries[p.id] ?? { bid: 0, tricks: 0 };
            const currentVal = phase === 'bids' ? e.bid : e.tricks;
            const setVal = (v: number) => {
              const clamped = Math.max(0, Math.min(cardsInRound, v));
              setEntries((prev) => ({
                ...prev,
                [p.id]: {
                  ...(prev[p.id] ?? { bid: 0, tricks: 0 }),
                  [phase === 'bids' ? 'bid' : 'tricks']: clamped,
                },
              }));
            };
            const previewPts = calcWizardPlayerScore(e);

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar name={p.name} color={p.color} size="sm" />
                    <span className="font-bold">{p.name}</span>
                  </div>
                  {phase === 'tricks' && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Angesagt: <strong>{e.bid}</strong></span>
                      <span
                        className={`rounded-lg px-2 py-0.5 font-extrabold tabular-nums ${
                          previewPts > 0
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                        }`}
                      >
                        {previewPts > 0 ? `+${previewPts}` : previewPts}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVal(currentVal - 1)}
                    className="h-10 w-10 rounded-xl bg-slate-200 text-lg font-bold active:scale-95 dark:bg-slate-800"
                  >
                    −
                  </button>
                  <div className="flex flex-1 flex-wrap gap-1">
                    {quickRange.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setVal(n)}
                        className={`h-10 min-w-9 flex-1 rounded-xl text-sm font-extrabold tabular-nums transition active:scale-95 ${
                          currentVal === n
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setVal(currentVal + 1)}
                    className="h-10 w-10 rounded-xl bg-slate-200 text-lg font-bold active:scale-95 dark:bg-slate-800"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
