import { ChevronRight, Trash2, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import { GameIcon } from '../common/GameIcon';
import { PlayerAvatar } from '../common/PlayerAvatar';

interface HistoryViewProps {
  onOpenMatch: (matchId: string) => void;
}

export function HistoryView({ onOpenMatch }: HistoryViewProps) {
  const allMatches = useStore((s) => s.matches);
  const deleteMatch = useStore((s) => s.deleteMatch);
  const finished = useMemo(
    () =>
      allMatches
        .filter((m) => m.status === 'finished')
        .sort(
          (a, b) =>
            new Date(b.finishedAt ?? b.updatedAt).getTime() -
            new Date(a.finishedAt ?? a.updatedAt).getTime(),
        ),
    [allMatches],
  );

  return (
    <div className="space-y-5 px-4 py-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Spielverlauf</h1>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Abgeschlossene Partien mit Endstand, Verlaufsdiagramm und direkter Revanche.
        </p>
      </header>

      {finished.length === 0 ? (
        <div className="sb-surface p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          Noch keine abgeschlossenen Partien. Beende eine Partie, um sie hier festzuhalten.
        </div>
      ) : (
        <div className="space-y-3">
          {finished.map((m) => {
            const standings = getStandings(m);
            const winner = standings[0];
            const dateStr = new Intl.DateTimeFormat('de-DE', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }).format(new Date(m.finishedAt ?? m.updatedAt));
            return (
              <div key={m.id} className="sb-surface flex items-center justify-between gap-2 p-4">
                <button
                  type="button"
                  onClick={() => onOpenMatch(m.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <GameIcon
                      gameId={m.gameId}
                      customColor={m.customTemplate?.color}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display truncate text-base font-bold">{m.title}</span>
                        <span className="shrink-0 text-xs" style={{ color: 'var(--text-muted)' }}>
                          {dateStr}
                        </span>
                      </div>
                      {winner && (
                        <div
                          className="mt-0.5 flex items-center gap-1.5 text-xs font-bold"
                          style={{ color: 'var(--gold)' }}
                        >
                          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Sieger: {winner.player.name} (
                            {m.gameId === 'blitz31'
                              ? winner.secondaryLabel
                              : `${winner.total} Pkt.`}
                            )
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {standings.map((s) => (
                      <span
                        key={s.player.id}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                      >
                        <PlayerAvatar name={s.player.name} color={s.player.color} size="xs" />
                        {s.player.name}:{' '}
                        <strong className="font-score">
                          {m.gameId === 'blitz31' ? s.secondaryLabel : s.total}
                        </strong>
                      </span>
                    ))}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => deleteMatch(m.id)}
                    aria-label={`Partie ${m.title} aus Verlauf löschen`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-500 transition-colors hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMatch(m.id)}
                    aria-label={`Details für ${m.title} öffnen`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
