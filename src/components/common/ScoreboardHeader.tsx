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
  const hasScores =
    match.rounds.length > 0 ||
    match.gameId === 'kniffel' ||
    match.customTemplate?.mode === 'categories';

  return (
    <div className="score-table-scroll flex gap-2.5 overflow-x-auto pb-1">
      {standings.map((s) => {
        const isFirst = s.rank === 1 && hasScores;
        const isDealer = dealer?.id === s.player.id;
        return (
          <div
            key={s.player.id}
            className="relative flex min-w-[112px] flex-1 flex-col justify-between border px-3.5 py-3 transition-colors"
            style={{
              borderRadius: 'var(--radius-card)',
              backgroundColor: isFirst ? 'var(--gold-soft)' : 'var(--bg-surface)',
              borderColor: isFirst ? 'var(--gold-border)' : 'var(--border-subtle)',
              opacity: s.isEliminated ? 0.55 : 1,
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.player.color }}
                />
                <span className="truncate text-xs font-bold">{s.player.name}</span>
              </div>
              {isFirst ? (
                <Crown
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--gold)' }}
                  aria-label="Führend"
                />
              ) : (
                <span className="font-score text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  #{s.rank}
                </span>
              )}
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-1.5">
              <span className="font-score text-2xl font-bold tracking-tight">
                {match.gameId === 'blitz31' ? s.secondaryLabel : s.total}
              </span>
              {match.gameId !== 'blitz31' && s.secondaryLabel && (
                <span
                  className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-soft-text)',
                  }}
                >
                  {s.secondaryLabel}
                </span>
              )}
            </div>

            {isDealer && (
              <button
                type="button"
                onClick={onRotateDealer}
                aria-label={`Geber ist ${s.player.name}. Tippen zum Weitergeben.`}
                title="Geber wechseln"
                className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Disc3 className="h-3 w-3" aria-hidden="true" /> Geber
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
