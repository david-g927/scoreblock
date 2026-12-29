import { CheckCircle2, Grid2x2, Keyboard, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PHASE10_CARDS } from '../../data/cardDecks';
import { PHASE10_PHASES } from '../../data/phase10Phases';
import { calcPhase10State } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, Phase10PlayerEntry, QuickButtonDef } from '../../types/game';
import { CardTapCalculator } from '../common/CardTapCalculator';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

const PHASE10_BUTTONS: QuickButtonDef[] = [
  { id: 'p10_m5', label: '-5', op: 'add', value: -5 },
  { id: 'p10_5', label: '+5 (1–9)', op: 'add', value: 5 },
  { id: 'p10_10', label: '+10 (10–12)', op: 'add', value: 10 },
  { id: 'p10_15', label: '+15 (Aussetzen)', op: 'add', value: 15 },
  { id: 'p10_25', label: '+25 (Joker)', op: 'add', value: 25 },
  { id: 'p10_0', label: '0 (Sieger)', op: 'set', value: 0 },
];

export function Phase10Tracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [entries, setEntries] = useState<Record<string, Phase10PlayerEntry>>({});
  const [inputMode, setInputMode] = useState<'number' | 'cards'>('number');

  const totalPhases = match.config.phase10TotalPhases ?? 10;
  const p10State = calcPhase10State(match);

  const openNew = () => {
    setEditingRound(null);
    setEntries(
      Object.fromEntries(
        match.players.map((p) => [p.id, { penaltyPoints: 0, phaseCompleted: false }]),
      ),
    );
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    setEditingRound(r);
    setEntries(
      Object.fromEntries(
        match.players.map((p) => [
          p.id,
          r.meta?.phase10?.[p.id]
            ? { ...r.meta.phase10[p.id] }
            : { penaltyPoints: r.scores[p.id] ?? 0, phaseCompleted: false },
        ]),
      ),
    );
    setModalOpen(true);
  };

  const handleSave = () => {
    const scores = Object.fromEntries(
      match.players.map((p) => [p.id, entries[p.id]?.penaltyPoints ?? 0]),
    );
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores,
        meta: { ...editingRound.meta, phase10: entries },
      });
    } else {
      addRound(match.id, {
        scores,
        meta: { phase10: entries },
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Phase Progress Cards */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {match.players.map((p) => {
          const st = p10State[p.id];
          const done = st.completedPhases >= totalPhases;
          const phaseInfo = PHASE10_PHASES[Math.min(st.phase - 1, PHASE10_PHASES.length - 1)];
          const pct = Math.min(100, (st.completedPhases / totalPhases) * 100);
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlayerAvatar name={p.name} color={p.color} size="sm" />
                  <div>
                    <div className="text-sm font-bold">{p.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {done
                        ? 'Alle Phasen abgeschlossen!'
                        : `Phase ${st.phase}: ${phaseInfo?.short ?? ''}`}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold tabular-nums">{st.penaltyPoints}</div>
                  <div className="text-[10px] text-slate-400">Strafpkt.</div>
                </div>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-purple-600 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Round Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="sticky left-0 z-10 w-12 bg-slate-50 px-3 py-3 text-left text-xs font-bold text-slate-400 dark:bg-slate-950">
                  R
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[84px] px-3 py-2.5 text-right text-xs font-bold">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {match.rounds.length === 0 ? (
                <tr>
                  <td colSpan={match.players.length + 1} className="px-4 py-8 text-center text-sm text-slate-400">
                    Noch keine Runde eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-purple-50/40 dark:hover:bg-purple-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-2.5 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const pe = r.meta?.phase10?.[p.id];
                      return (
                        <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                          <span className="font-bold">+{r.scores[p.id] ?? 0}</span>
                          {pe?.phaseCompleted && (
                            <span className="ml-1 inline-block rounded bg-emerald-100 px-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                              ✓ P+1
                            </span>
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-600 py-3.5 text-base font-bold text-white shadow-lg shadow-purple-600/20 transition hover:bg-purple-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Runde {match.rounds.length + 1} eintragen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={editingRound ? `Phase 10 – Runde ${editingRound.roundNumber}` : `Phase 10 – Runde ${match.rounds.length + 1}`}
        subtitle="Phase abgehakt markieren + Strafpunkte für übrige Handkarten"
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
              className="flex-1 rounded-xl bg-purple-600 py-2.5 text-sm font-bold text-white"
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
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" /> Karten antippen
            </button>
          </div>

          {match.players.map((p) => {
            const e = entries[p.id] ?? { penaltyPoints: 0, phaseCompleted: false };
            const curPhaseNum = Math.min(totalPhases, p10State[p.id]?.phase ?? 1);
            const phaseInfo = PHASE10_PHASES[curPhaseNum - 1];

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar name={p.name} color={p.color} size="sm" />
                    <div>
                      <div className="font-bold">{p.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Phase {curPhaseNum}: {phaseInfo?.short}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...e, phaseCompleted: !e.phaseCompleted },
                      }))
                    }
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition active:scale-95 ${
                      e.phaseCompleted
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Phase {curPhaseNum} geschafft
                  </button>
                </div>

                {inputMode === 'cards' ? (
                  <CardTapCalculator
                    cards={PHASE10_CARDS}
                    columns={5}
                    currentValue={e.penaltyPoints}
                    hint="Tippe jede übrige Handkarte an"
                    onChange={(sum) =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...e, penaltyPoints: sum },
                      }))
                    }
                  />
                ) : (
                  <QuickNumberInput
                    label={p.name}
                    value={e.penaltyPoints}
                    allowNegative={false}
                    quickButtons={PHASE10_BUTTONS}
                    onChange={(val) =>
                      setEntries((prev) => ({
                        ...prev,
                        [p.id]: { ...e, penaltyPoints: val },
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
