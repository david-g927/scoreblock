import { Crown, Disc3 } from 'lucide-react';
import { getCurrentDealer, getStandings } from '../../engine/scoring';
import type { Match } from '../../types/game';

interface ScoreboardHeaderProps {
  match: Match;
  onRotateDealer?: () => void;
}

export function ScoreboardHeader({ match, onRotateDealer }: ScoreboardHeaderProps) {
  const standings = getStandings(match);
  const dealer = match.config.showDealer ? getCurrentDealer(match) : undefined;

  return (
    <div className="space-y-2">
      <div className="score-table-scroll flex gap-2 overflow-x-auto pb-1">
        {standings.map((s) => {
          const isFirst = s.rank === 1 && (match.rounds.length > 0 || match.gameId === 'kniffel' || match.customTemplate?.mode === 'categories');
          const isDealer = dealer?.id === s.player.id;
          return (
            <div
              key={s.player.id}
              className={`relative flex min-w-[104px] flex-1 flex-col justify-between rounded-2xl border px-3 py-2.5 transition ${
                s.isEliminated
                  ? 'border-slate-200 bg-slate-100/80 opacity-60 dark:border-slate-800 dark:bg-slate-900/50'
                  : isFirst
                    ? 'border-amber-300 bg-amber-50/70 shadow-xs dark:border-amber-700/70 dark:bg-amber-950/30'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.player.color }}
                  />
                  <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {s.player.name}
                  </span>
                </div>
                {isFirst ? (
                  <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">#{s.rank}</span>
                )}
              </div>

              <div className="mt-1 flex items-baseline justify-between gap-1">
                <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {match.gameId === 'blitz31' ? s.secondaryLabel : s.total}
                </span>
                {match.gameId !== 'blitz31' && s.secondaryLabel && (
                  <span className="truncate rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                    {s.secondaryLabel}
                  </span>
                )}
              </div>

              {isDealer && (
                <button
                  type="button"
                  onClick={onRotateDealer}
                  title="Geber wechseln"
                  className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Disc3 className="h-2.5 w-2.5" /> Geber
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
