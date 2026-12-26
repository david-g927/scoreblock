import { getProgressionSeries } from '../../engine/scoring';
import type { Match } from '../../types/game';

interface RoundChartProps {
  match: Match;
}

export function RoundChart({ match }: RoundChartProps) {
  const series = getProgressionSeries(match);
  const roundCount = match.rounds.length;

  if (roundCount === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Noch keine Runden für ein Verlaufsdiagramm vorhanden.
      </div>
    );
  }

  const allValues = series.flatMap((s) => s.points);
  const target = match.config.targetScore;
  if (typeof target === 'number' && target > 0) {
    allValues.push(target);
  }

  const rawMin = Math.min(0, ...allValues);
  const rawMax = Math.max(10, ...allValues);
  const pad = Math.max(2, (rawMax - rawMin) * 0.1);
  const minVal = rawMin - (rawMin < 0 ? pad : 0);
  const maxVal = rawMax + pad;
  const span = Math.max(1, maxVal - minVal);

  const width = 560;
  const height = 240;
  const ml = 42;
  const mr = 16;
  const mt = 16;
  const mb = 28;
  const plotW = width - ml - mr;
  const plotH = height - mt - mb;

  const xFor = (roundIdx: number) => ml + (roundIdx / Math.max(1, roundCount)) * plotW;
  const yFor = (val: number) => mt + ((maxVal - val) / span) * plotH;

  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => minVal + (span * i) / ticks);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[320px]">
          {yTicks.map((val, i) => {
            const y = yFor(val);
            return (
              <g key={i}>
                <line
                  x1={ml}
                  x2={width - mr}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeWidth={1}
                />
                <text
                  x={ml - 6}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {Math.round(val)}
                </text>
              </g>
            );
          })}

          {typeof target === 'number' && target > 0 && (
            <g>
              <line
                x1={ml}
                x2={width - mr}
                y1={yFor(target)}
                y2={yFor(target)}
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              <text
                x={width - mr}
                y={yFor(target) - 4}
                textAnchor="end"
                className="fill-amber-500 text-[10px] font-semibold"
              >
                Ziel {target}
              </text>
            </g>
          )}

          {series.map(({ player, points }) => {
            const d = points
              .map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(val).toFixed(1)}`)
              .join(' ');
            return (
              <g key={player.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={player.color}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {points.map((val, idx) => (
                  <circle
                    key={idx}
                    cx={xFor(idx)}
                    cy={yFor(val)}
                    r={idx === points.length - 1 ? 4 : 2.5}
                    fill={player.color}
                  />
                ))}
              </g>
            );
          })}

          {/* X-axis round labels */}
          {Array.from({ length: roundCount + 1 }, (_, i) => {
            if (roundCount > 12 && i !== 0 && i !== roundCount && i % Math.ceil(roundCount / 6) !== 0) {
              return null;
            }
            return (
              <text
                key={i}
                x={xFor(i)}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-400 text-[10px]"
              >
                {i === 0 ? 'Start' : `R${i}`}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap gap-2">
        {series.map(({ player, points }) => (
          <div
            key={player.id}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: player.color }} />
            <span className="text-slate-700 dark:text-slate-200">{player.name}</span>
            <span className="font-bold tabular-nums text-slate-900 dark:text-white">
              {points[points.length - 1]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
