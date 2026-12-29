import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_QUICK_BUTTONS } from '../../data/games';
import { getPlayerTotals, getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound } from '../../types/game';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

interface GeneralTrackerProps {
  match: Match;
}

export function GeneralTracker({ match }: GeneralTrackerProps) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [draftScores, setDraftScores] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [showCumulative, setShowCumulative] = useState(false);

  const quickButtons = match.config.quickButtons?.length
    ? match.config.quickButtons
    : DEFAULT_QUICK_BUTTONS;

  const totals = getPlayerTotals(match);
  const standings = getStandings(match);
  const rankMap = Object.fromEntries(standings.map((s) => [s.player.id, s.rank]));

  const openNewRound = () => {
    setEditingRound(null);
    setDraftScores(Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setNote('');
    setModalOpen(true);
  };

  const openEditRound = (round: MatchRound) => {
    setEditingRound(round);
    setDraftScores(
      Object.fromEntries(match.players.map((p) => [p.id, round.scores[p.id] ?? 0])),
    );
    setNote(round.meta?.note ?? '');
    setModalOpen(true);
  };

  const handleSave = () => {
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores: draftScores,
        meta: { ...editingRound.meta, note: note.trim() || undefined },
      });
    } else {
      addRound(match.id, {
        scores: draftScores,
        meta: { note: note.trim() || undefined },
      });
    }
    setModalOpen(false);
  };

  // Precompute cumulative scores per round for toggle
  const cumulativeByRound: Record<string, number>[] = [];
  const running: Record<string, number> = Object.fromEntries(match.players.map((p) => [p.id, 0]));
  for (const r of match.rounds) {
    for (const p of match.players) {
      running[p.id] = Math.round((running[p.id] + (r.scores[p.id] ?? 0)) * 100) / 100;
    }
    cumulativeByRound.push({ ...running });
  }

  return (
    <div className="space-y-4">
      {/* View toggle */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {match.rounds.length} {match.rounds.length === 1 ? 'Runde' : 'Runden'} – Zeile antippen zum Bearbeiten
        </span>
        <button
          type="button"
          onClick={() => setShowCumulative((v) => !v)}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {showCumulative ? 'Rundenpunkte zeigen' : 'Zwischensumme zeigen'}
        </button>
      </div>

      {/* Classic Block Table: Players = Columns, Rounds = Rows */}
      <div className="sb-surface overflow-hidden">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr
                className="border-b"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <th
                  className="sticky left-0 z-10 w-12 px-3 py-3 text-left text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    color: 'var(--text-muted)',
                  }}
                >
                  #
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[88px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="max-w-[90px] truncate text-xs font-bold">
                          {p.name}
                        </span>
                      </div>
                      <span
                        className="font-score text-[11px] font-bold"
                        style={{ color: 'var(--accent-soft-text)' }}
                      >
                        {totals[p.id]}{' '}
                        <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                          (#{rankMap[p.id]})
                        </span>
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {match.rounds.length === 0 ? (
                <tr>
                  <td
                    colSpan={match.players.length + 1}
                    className="px-4 py-10 text-center text-sm text-slate-400"
                  >
                    Noch keine Runde eingetragen. Tippe unten auf <strong>Neue Runde</strong>!
                  </td>
                </tr>
              ) : (
                match.rounds.map((round, idx) => (
                  <tr
                    key={round.id}
                    onClick={() => match.status === 'active' && openEditRound(round)}
                    className={`transition ${
                      match.status === 'active'
                        ? 'cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20'
                        : ''
                    }`}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      <div className="flex items-center gap-1">
                        <span>R{round.roundNumber}</span>
                        {match.status === 'active' && (
                          <Edit3 className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </td>
                    {match.players.map((p) => {
                      const delta = round.scores[p.id] ?? 0;
                      const cum = cumulativeByRound[idx]?.[p.id] ?? 0;
                      return (
                        <td key={p.id} className="px-3 py-3 text-right tabular-nums">
                          {showCumulative ? (
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">{cum}</span>
                              <span
                                className={`ml-1 text-[11px] ${
                                  delta > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : delta < 0
                                      ? 'text-rose-500'
                                      : 'text-slate-400'
                                }`}
                              >
                                ({delta >= 0 ? `+${delta}` : delta})
                              </span>
                            </div>
                          ) : (
                            <span
                              className={`font-semibold ${
                                delta > 0
                                  ? 'text-slate-900 dark:text-white'
                                  : delta < 0
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
            {match.rounds.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-extrabold dark:border-slate-700 dark:bg-slate-950/80">
                  <td className="sticky left-0 bg-slate-50 px-3 py-3 text-xs uppercase text-slate-500 dark:bg-slate-950">
                    Σ
                  </td>
                  {match.players.map((p) => (
                    <td
                      key={p.id}
                      className="px-3 py-3 text-right text-base tabular-nums text-slate-900 dark:text-white"
                    >
                      {totals[p.id]}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Primary Add Round CTA */}
      {match.status === 'active' && (
        <button
          type="button"
          onClick={openNewRound}
          className="sb-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-base font-bold shadow-md"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Runde {match.rounds.length + 1} eintragen
        </button>
      )}

      {/* Round Entry / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingRound
            ? `Runde ${editingRound.roundNumber} bearbeiten`
            : `Runde ${match.rounds.length + 1} eintragen`
        }
        subtitle="Direkt Zahl oder Rechnung eingeben (z.B. 12+8) oder Schnell-Buttons nutzen"
        footer={
          <div className="flex gap-2">
            {editingRound && (
              <button
                type="button"
                onClick={() => {
                  deleteRound(match.id, editingRound.id);
                  setModalOpen(false);
                }}
                className="flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400"
                title="Runde löschen"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {match.players.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PlayerAvatar name={p.name} color={p.color} size="sm" />
                  <span className="font-bold">{p.name}</span>
                </div>
                <span className="text-xs font-semibold tabular-nums text-slate-400">
                  Aktuell: {totals[p.id]}
                </span>
              </div>
              <QuickNumberInput
                label={p.name}
                value={draftScores[p.id] ?? 0}
                onChange={(val) => setDraftScores((prev) => ({ ...prev, [p.id]: val }))}
                quickButtons={quickButtons}
              />
            </div>
          ))}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Notiz zur Runde (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="z.B. Sonderregel, Bonus..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
