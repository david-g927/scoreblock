import { Dices, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { calcKniffelSummary } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { KniffelFieldKey, Match } from '../../types/game';
import { Modal } from '../common/Modal';
import { TouchNumberInput } from '../common/TouchNumberInput';

interface KniffelRowDef {
  key: KniffelFieldKey;
  label: string;
  section: 'upper' | 'lower';
  dieValue?: number;
  fixedValue?: number;
}

const KNIFFEL_ROWS: KniffelRowDef[] = [
  { key: 'ones', label: '1er', section: 'upper', dieValue: 1 },
  { key: 'twos', label: '2er', section: 'upper', dieValue: 2 },
  { key: 'threes', label: '3er', section: 'upper', dieValue: 3 },
  { key: 'fours', label: '4er', section: 'upper', dieValue: 4 },
  { key: 'fives', label: '5er', section: 'upper', dieValue: 5 },
  { key: 'sixes', label: '6er', section: 'upper', dieValue: 6 },
  { key: 'threeOfAKind', label: 'Dreierpasch', section: 'lower' },
  { key: 'fourOfAKind', label: 'Viererpasch', section: 'lower' },
  { key: 'fullHouse', label: 'Full House', section: 'lower', fixedValue: 25 },
  { key: 'smallStraight', label: 'Kl. Straße', section: 'lower', fixedValue: 30 },
  { key: 'largeStraight', label: 'Gr. Straße', section: 'lower', fixedValue: 40 },
  { key: 'kniffel', label: 'Kniffel', section: 'lower', fixedValue: 50 },
  { key: 'chance', label: 'Chance', section: 'lower' },
];

export function KniffelTracker({ match }: { match: Match }) {
  const setKniffelField = useStore((s) => s.setKniffelField);
  const setKniffelExtraCount = useStore((s) => s.setKniffelExtraCount);

  const [editing, setEditing] = useState<{ playerId: string; row: KniffelRowDef } | null>(null);
  const [customVal, setCustomVal] = useState('');

  const bonusVal = match.config.kniffelBonusValue ?? 100;
  const summaries = Object.fromEntries(
    match.players.map((p) => [p.id, calcKniffelSummary(match.kniffelState?.[p.id], bonusVal)]),
  );

  const openCell = (playerId: string, row: KniffelRowDef) => {
    if (match.status !== 'active') return;
    const cur = match.kniffelState?.[playerId]?.fields?.[row.key];
    setCustomVal(typeof cur === 'number' ? String(cur) : '');
    setEditing({ playerId, row });
  };

  const applyValue = (val: number | null) => {
    if (!editing) return;
    setKniffelField(match.id, editing.playerId, editing.row.key, val);
    setEditing(null);
  };

  const editingPlayer = editing
    ? match.players.find((p) => p.id === editing.playerId)
    : undefined;

  const upperRows = KNIFFEL_ROWS.filter((r) => r.section === 'upper');
  const lowerRows = KNIFFEL_ROWS.filter((r) => r.section === 'lower');

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="sticky left-0 z-10 min-w-[126px] bg-slate-50 px-3 py-3 text-left text-xs font-bold uppercase text-slate-500 dark:bg-slate-950">
                  Feld
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[80px] px-2 py-2.5 text-center">
                    <div className="flex flex-col items-center gap-0.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="max-w-[78px] truncate text-xs font-bold">{p.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {upperRows.map((row) => (
                <tr key={row.key}>
                  <td className="sticky left-0 bg-white px-3 py-2.5 font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {row.label}
                  </td>
                  {match.players.map((p) => {
                    const val = match.kniffelState?.[p.id]?.fields?.[row.key];
                    return (
                      <td key={p.id} className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => openCell(p.id, row)}
                          className={`h-10 w-full rounded-xl text-sm font-bold tabular-nums transition active:scale-95 ${
                            typeof val === 'number'
                              ? val === 0
                                ? 'bg-slate-100 text-slate-400 line-through dark:bg-slate-800'
                                : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                              : 'border border-dashed border-slate-200 text-slate-300 hover:border-indigo-400 dark:border-slate-700'
                          }`}
                        >
                          {typeof val === 'number' ? val : '·'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Upper Sum + Bonus */}
              <tr className="bg-slate-50/90 text-xs font-bold dark:bg-slate-950/60">
                <td className="sticky left-0 bg-slate-50 px-3 py-2 text-slate-500 dark:bg-slate-950">
                  Oben (Soll 63)
                </td>
                {match.players.map((p) => {
                  const s = summaries[p.id];
                  return (
                    <td key={p.id} className="px-2 py-2 text-center tabular-nums">
                      <div>{s.upperSum}</div>
                      <div
                        className={`text-[10px] ${
                          s.upperParDelta >= 0 ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {s.upperParDelta >= 0 ? `+${s.upperParDelta}` : s.upperParDelta} Soll
                      </div>
                    </td>
                  );
                })}
              </tr>
              <tr className="bg-emerald-50/50 text-xs font-bold dark:bg-emerald-950/20">
                <td className="sticky left-0 bg-emerald-50/90 px-3 py-2 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  Bonus (+35)
                </td>
                {match.players.map((p) => {
                  const s = summaries[p.id];
                  return (
                    <td
                      key={p.id}
                      className="px-2 py-2 text-center tabular-nums text-emerald-700 dark:text-emerald-300"
                    >
                      {s.upperBonus > 0 ? '+35' : `noch ${Math.max(0, 63 - s.upperSum)}`}
                    </td>
                  );
                })}
              </tr>

              {/* Lower section */}
              {lowerRows.map((row) => (
                <tr key={row.key}>
                  <td className="sticky left-0 bg-white px-3 py-2.5 font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    <div>{row.label}</div>
                    {row.fixedValue && (
                      <div className="text-[10px] font-normal text-slate-400">{row.fixedValue} Pkt.</div>
                    )}
                  </td>
                  {match.players.map((p) => {
                    const val = match.kniffelState?.[p.id]?.fields?.[row.key];
                    return (
                      <td key={p.id} className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => openCell(p.id, row)}
                          className={`h-10 w-full rounded-xl text-sm font-bold tabular-nums transition active:scale-95 ${
                            typeof val === 'number'
                              ? val === 0
                                ? 'bg-slate-100 text-slate-400 line-through dark:bg-slate-800'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'border border-dashed border-slate-200 text-slate-300 hover:border-rose-400 dark:border-slate-700'
                          }`}
                        >
                          {typeof val === 'number' ? val : '·'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Extra Kniffels */}
              {bonusVal > 0 && (
                <tr>
                  <td className="sticky left-0 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    Extra-Kniffel (+{bonusVal})
                  </td>
                  {match.players.map((p) => {
                    const cnt = match.kniffelState?.[p.id]?.extraKniffels ?? 0;
                    return (
                      <td key={p.id} className="p-1.5 text-center">
                        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                          <button
                            type="button"
                            disabled={match.status !== 'active' || cnt === 0}
                            onClick={() => setKniffelExtraCount(match.id, p.id, cnt - 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-600 disabled:opacity-30 dark:bg-slate-900"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-5 text-xs font-extrabold tabular-nums">{cnt}</span>
                          <button
                            type="button"
                            disabled={match.status !== 'active'}
                            onClick={() => setKniffelExtraCount(match.id, p.id, cnt + 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-600 disabled:opacity-30 dark:bg-slate-900"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              )}
            </tbody>

            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-extrabold dark:border-slate-700 dark:bg-slate-950">
                <td className="sticky left-0 bg-slate-50 px-3 py-3 text-xs uppercase text-slate-500 dark:bg-slate-950">
                  Gesamt
                </td>
                {match.players.map((p) => (
                  <td key={p.id} className="px-2 py-3 text-center text-lg tabular-nums">
                    {summaries[p.id].grandTotal}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 1-Tap Kniffel Cell Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `${editingPlayer?.name} – ${editing.row.label}` : ''}
        subtitle="1-Tap Auswahl oder eigenen Wert eintragen"
      >
        {editing && (
          <div className="space-y-4">
            {editing.row.dieValue ? (
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2, 3, 4, 5].map((mult) => {
                  const pts = mult * editing.row.dieValue!;
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => applyValue(pts)}
                      className={`flex flex-col items-center rounded-2xl py-3.5 font-extrabold transition active:scale-95 ${
                        mult === 0
                          ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300'
                          : 'bg-indigo-600 text-white shadow-sm'
                      }`}
                    >
                      <span className="text-xl tabular-nums">{pts}</span>
                      <span className="text-[11px] font-medium opacity-80">
                        {mult === 0 ? 'Streichen' : `${mult}× ${editing.row.dieValue}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : editing.row.fixedValue ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => applyValue(editing.row.fixedValue!)}
                  className="flex flex-col items-center rounded-2xl bg-emerald-600 py-5 font-extrabold text-white shadow-sm active:scale-95"
                >
                  <Dices className="mb-1 h-6 w-6" />
                  <span className="text-2xl tabular-nums">{editing.row.fixedValue}</span>
                  <span className="text-xs opacity-85">Geschafft!</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyValue(0)}
                  className="flex flex-col items-center justify-center rounded-2xl bg-slate-100 py-5 font-extrabold text-slate-600 active:scale-95 dark:bg-slate-800 dark:text-slate-300"
                >
                  <span className="text-2xl tabular-nums">0</span>
                  <span className="text-xs">Streichen</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <TouchNumberInput
                    label={`${editingPlayer?.name ?? ''} – ${editing.row.label}`}
                    min={0}
                    max={30}
                    align="right"
                    autoFocusOnDesktop
                    value={customVal === '' ? null : Number(customVal)}
                    onChange={(val) => setCustomVal(val === null ? '' : String(val))}
                    placeholder="Augensumme (5–30)"
                    className="h-12 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-right text-xl font-extrabold tabular-nums outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => applyValue(Number(customVal) || 0)}
                    className="rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white"
                  >
                    OK
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 12, 15, 18, 20, 22, 24, 25, 28, 30].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => applyValue(v)}
                      className={`rounded-xl px-3 py-2 text-xs font-bold ${
                        v === 0
                          ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                      }`}
                    >
                      {v === 0 ? 'Streichen (0)' : v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => applyValue(null)}
              className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Feld wieder leeren
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
