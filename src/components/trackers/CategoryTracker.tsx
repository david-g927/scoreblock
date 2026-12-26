import { getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match } from '../../types/game';

interface CategoryTrackerProps {
  match: Match;
}

export function CategoryTracker({ match }: CategoryTrackerProps) {
  const setCategoryScore = useStore((s) => s.setCategoryScore);
  const categories = match.customTemplate?.categories ?? [];
  const totals = getPlayerTotals(match);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="score-table-scroll overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
              <th className="sticky left-0 z-10 min-w-[130px] bg-slate-50 px-3 py-3 text-left text-xs font-bold uppercase text-slate-500 dark:bg-slate-950">
                Kategorie
              </th>
              {match.players.map((p) => (
                <th key={p.id} className="min-w-[92px] px-2.5 py-3 text-center">
                  <div className="flex flex-col items-center gap-0.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="max-w-[84px] truncate text-xs font-bold">{p.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="sticky left-0 bg-white px-3 py-2.5 font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                  <div className="flex items-center gap-1.5">
                    <span>{cat.name}</span>
                    {cat.negative && (
                      <span className="rounded bg-rose-100 px-1 text-[10px] font-bold text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                        −
                      </span>
                    )}
                  </div>
                </td>
                {match.players.map((p) => {
                  const val = match.categoryScores?.[cat.id]?.[p.id];
                  return (
                    <td key={p.id} className="px-2 py-2">
                      <input
                        type="number"
                        disabled={match.status !== 'active'}
                        value={val ?? ''}
                        placeholder="–"
                        onChange={(e) => {
                          const raw = e.target.value;
                          setCategoryScore(
                            match.id,
                            cat.id,
                            p.id,
                            raw === '' ? null : Number(raw),
                          );
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-center text-sm font-bold tabular-nums outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 bg-slate-50 font-extrabold dark:border-slate-700 dark:bg-slate-950">
              <td className="sticky left-0 bg-slate-50 px-3 py-3 text-xs uppercase text-slate-500 dark:bg-slate-950">
                Gesamt
              </td>
              {match.players.map((p) => (
                <td key={p.id} className="px-2 py-3 text-center text-lg tabular-nums">
                  {totals[p.id]}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
