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
                className="sticky left-0 z-10 min-w-[130px] px-3 py-3 text-left text-xs font-bold"
                style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
              >
                Kategorie
              </th>
              {match.players.map((p) => (
                <th key={p.id} className="min-w-[92px] px-2.5 py-3 text-center">
                  <div className="flex flex-col items-center gap-0.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="max-w-[84px] truncate text-xs font-bold">{p.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td
                  className="sticky left-0 px-3 py-2.5 font-semibold"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{cat.name}</span>
                    {cat.negative && (
                      <span className="rounded bg-rose-500/15 px-1.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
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
                        aria-label={`${cat.name} für ${p.name}`}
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
                        className="sb-input font-score w-full px-2 py-2 text-center text-sm font-bold"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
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
