import { Minus, Plus } from 'lucide-react';
import { calcSevenWondersTotal } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, SevenWondersPlayerSheet } from '../../types/game';
import { TouchNumberInput } from '../common/TouchNumberInput';

const DIRECT_CATEGORIES: {
  key: keyof SevenWondersPlayerSheet;
  label: string;
  color: string;
  allowNegative?: boolean;
}[] = [
  { key: 'military', label: 'Militär', color: '#dc2626', allowNegative: true },
  { key: 'treasury', label: 'Schatzkammer', color: '#ca8a04' },
  { key: 'wonders', label: 'Wunder', color: '#92400e' },
  { key: 'civilian', label: 'Zivil (Blau)', color: '#2563eb' },
  { key: 'commercial', label: 'Handel (Gelb)', color: '#d97706' },
  { key: 'guilds', label: 'Gilden (Lila)', color: '#7c3aed' },
];

const SCIENCE_SYMBOLS: { key: 'scienceTablet' | 'scienceCompass' | 'scienceGear'; label: string }[] = [
  { key: 'scienceTablet', label: 'Tafel' },
  { key: 'scienceCompass', label: 'Zirkel' },
  { key: 'scienceGear', label: 'Zahnrad' },
];

export function SevenWondersTracker({ match }: { match: Match }) {
  const setSevenWondersField = useStore((s) => s.setSevenWondersField);
  const readOnly = match.status !== 'active';

  const totals = Object.fromEntries(
    match.players.map((p) => [p.id, calcSevenWondersTotal(match.sevenWondersState?.[p.id])]),
  );

  return (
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
                className="sticky left-0 z-10 min-w-[138px] px-3 py-3 text-left text-xs font-bold"
                style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
              >
                Kategorie
              </th>
              {match.players.map((p) => (
                <th key={p.id} className="min-w-[104px] px-2.5 py-3 text-center">
                  <div className="flex flex-col items-center gap-0.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="max-w-[92px] truncate text-xs font-bold">{p.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {DIRECT_CATEGORIES.map((cat) => (
              <tr key={cat.key}>
                <td
                  className="sticky left-0 px-3 py-2.5 font-semibold"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs font-bold">{cat.label}</span>
                  </div>
                </td>
                {match.players.map((p) => {
                  const val = match.sevenWondersState?.[p.id]?.[cat.key] ?? 0;
                  return (
                    <td key={p.id} className="px-2 py-2">
                      <TouchNumberInput
                        label={`${cat.label} für ${p.name}`}
                        allowNegative={Boolean(cat.allowNegative)}
                        disabled={readOnly}
                        value={val}
                        placeholder="0"
                        onChange={(n) =>
                          setSevenWondersField(
                            match.id,
                            p.id,
                            cat.key,
                            cat.allowNegative ? (n ?? 0) : Math.max(0, n ?? 0),
                          )
                        }
                        className="sb-input font-score w-full px-2 py-2 text-center text-sm font-bold"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}

            {/* Science Symbols Auto-Calculator */}
            {SCIENCE_SYMBOLS.map((sym) => (
              <tr key={sym.key}>
                <td
                  className="sticky left-0 px-3 py-2 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full bg-emerald-600"
                    />
                    <span>Wiss.: {sym.label}</span>
                  </div>
                </td>
                {match.players.map((p) => {
                  const val = match.sevenWondersState?.[p.id]?.[sym.key] ?? 0;
                  return (
                    <td key={p.id} className="px-2 py-1.5 text-center">
                      <div
                        className="inline-flex items-center gap-1 rounded-xl p-1"
                        style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                      >
                        <button
                          type="button"
                          disabled={readOnly || val === 0}
                          aria-label={`${sym.label} verringern für ${p.name}`}
                          onClick={() => setSevenWondersField(match.id, p.id, sym.key, val - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-30"
                          style={{ backgroundColor: 'var(--bg-surface)' }}
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="font-score min-w-5 text-xs font-bold">{val}</span>
                        <button
                          type="button"
                          disabled={readOnly}
                          aria-label={`${sym.label} erhöhen für ${p.name}`}
                          onClick={() => setSevenWondersField(match.id, p.id, sym.key, val + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-30"
                          style={{ backgroundColor: 'var(--bg-surface)' }}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}

            <tr style={{ backgroundColor: 'var(--bg-surface-muted)' }}>
              <td
                className="sticky left-0 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-400"
                style={{ backgroundColor: 'var(--bg-surface-muted)' }}
              >
                Wissenschaft Σ
              </td>
              {match.players.map((p) => (
                <td
                  key={p.id}
                  className="font-score px-2 py-2 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400"
                >
                  {totals[p.id].science}
                </td>
              ))}
            </tr>
          </tbody>

          <tfoot>
            <tr
              className="border-t-2 font-extrabold"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <td
                className="sticky left-0 px-3 py-3 text-xs uppercase"
                style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
              >
                Gesamt
              </td>
              {match.players.map((p) => (
                <td key={p.id} className="font-score px-2 py-3 text-center text-lg font-bold">
                  {totals[p.id].total}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
