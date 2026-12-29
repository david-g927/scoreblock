import { Grid2x2, Keyboard, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { SECHSNIMMT_CARDS } from '../../data/cardDecks';
import { getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, QuickButtonDef } from '../../types/game';
import { CardTapCalculator } from '../common/CardTapCalculator';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { QuickNumberInput } from '../common/QuickNumberInput';

const HORNOCHSEN_BUTTONS: QuickButtonDef[] = [
  { id: 'snm1', label: '-1', op: 'add', value: -1 },
  { id: 'sn1', label: '+1', op: 'add', value: 1 },
  { id: 'sn2', label: '+2', op: 'add', value: 2 },
  { id: 'sn3', label: '+3', op: 'add', value: 3 },
  { id: 'sn5', label: '+5', op: 'add', value: 5 },
  { id: 'sn7', label: '+7 (55)', op: 'add', value: 7 },
  { id: 'sn0', label: '0', op: 'set', value: 0 },
];

export function SechsNimmtTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [inputMode, setInputMode] = useState<'number' | 'cards'>('number');

  const totals = getPlayerTotals(match);
  const target = match.config.targetScore ?? 66;

  const openNew = () => {
    setEditingRound(null);
    setScores(Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    setEditingRound(r);
    setScores(Object.fromEntries(match.players.map((p) => [p.id, r.scores[p.id] ?? 0])));
    setModalOpen(true);
  };

  const handleSave = () => {
    if (editingRound) {
      updateRound(match.id, editingRound.id, { scores });
    } else {
      addRound(match.id, { scores });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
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
                  style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
                >
                  R
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[88px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[90px] truncate text-xs font-bold">{p.name}</span>
                      <span
                        className="font-score text-xs font-bold"
                        style={{ color: totals[p.id] >= target ? '#e11d48' : 'var(--accent-soft-text)' }}
                      >
                        {totals[p.id]} / {target}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {match.rounds.length === 0 ? (
                <tr>
                  <td
                    colSpan={match.players.length + 1}
                    className="px-4 py-10 text-center text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Noch keine 6-nimmt!-Runde eingetragen. Wenigste Hornochsen gewinnen!
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5' : ''}
                  >
                    <td
                      className="font-score sticky left-0 px-3 py-3 text-xs font-bold"
                      style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
                    >
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const val = r.scores[p.id] ?? 0;
                      return (
                        <td key={p.id} className="font-score px-3 py-3 text-right font-bold">
                          {val === 0 ? (
                            <span style={{ color: 'var(--text-muted)' }}>0</span>
                          ) : (
                            <span>+{val}</span>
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
          className="sb-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-base font-bold shadow-md"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Runde {match.rounds.length + 1} eintragen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={`6 nimmt! – Runde ${editingRound ? editingRound.roundNumber : match.rounds.length + 1}`}
        subtitle="Gesammelte Hornochsen der Runde eintragen"
        footer={
          <div className="flex gap-2">
            {editingRound && (
              <button
                type="button"
                aria-label="Runde löschen"
                onClick={() => {
                  deleteRound(match.id, editingRound.id);
                  setModalOpen(false);
                }}
                className="rounded-xl border border-rose-300 bg-rose-500/10 px-3.5 py-2.5 text-rose-600 dark:border-rose-900 dark:text-rose-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 rounded-xl border py-2.5 text-sm font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="sb-btn-primary flex-1 py-2.5 text-sm font-bold"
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
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" /> Karten antippen (1–7 🐂)
            </button>
          </div>

          {match.players.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PlayerAvatar name={p.name} color={p.color} size="sm" />
                  <span className="font-bold">{p.name}</span>
                </div>
                <span className="font-score text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Stand: {totals[p.id]} / {target}
                </span>
              </div>
              {inputMode === 'cards' ? (
                <CardTapCalculator
                  cards={SECHSNIMMT_CARDS}
                  columns={5}
                  currentValue={scores[p.id] ?? 0}
                  hint="Tippe jede genommene Karte nach Hornochsen-Anzahl an"
                  onChange={(sum) => setScores((prev) => ({ ...prev, [p.id]: sum }))}
                />
              ) : (
                <QuickNumberInput
                  label={p.name}
                  value={scores[p.id] ?? 0}
                  allowNegative={false}
                  quickButtons={HORNOCHSEN_BUTTONS}
                  onChange={(val) => setScores((prev) => ({ ...prev, [p.id]: val }))}
                />
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
