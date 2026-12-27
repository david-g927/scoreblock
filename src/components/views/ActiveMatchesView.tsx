import { Play, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import { GameIcon } from '../common/GameIcon';
import { PlayerAvatar } from '../common/PlayerAvatar';

interface ActiveMatchesViewProps {
  onOpenMatch: (matchId: string) => void;
  onGoHome: () => void;
}

export function ActiveMatchesView({ onOpenMatch, onGoHome }: ActiveMatchesViewProps) {
  const allMatches = useStore((s) => s.matches);
  const deleteMatch = useStore((s) => s.deleteMatch);
  const matches = useMemo(
    () => allMatches.filter((m) => m.status === 'active'),
    [allMatches],
  );

  return (
    <div className="space-y-5 px-4 py-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Laufende Partien</h1>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Pausiere beliebig viele Spiele und mach jederzeit genau dort weiter.
        </p>
      </header>

      {matches.length === 0 ? (
        <div className="sb-surface p-10 text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            Aktuell läuft keine Partie.
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="sb-btn-primary mt-4 px-5 py-2.5 text-sm font-bold"
          >
            Neues Spiel starten
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => {
            const standings = getStandings(m);
            const updated = new Intl.DateTimeFormat('de-DE', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            }).format(new Date(m.updatedAt));
            return (
              <div key={m.id} className="sb-surface overflow-hidden">
                <div className="flex items-start justify-between gap-3 p-4">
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
                          <h2 className="font-display truncate text-base font-bold">{m.title}</h2>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent-soft-text)',
                            }}
                          >
                            {m.rounds.length} Runden
                          </span>
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Zuletzt aktiv: {updated}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {standings.map((s) => (
                        <div
                          key={s.player.id}
                          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs"
                          style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                        >
                          <PlayerAvatar name={s.player.name} color={s.player.color} size="xs" />
                          <span className="font-semibold">{s.player.name}</span>
                          <span
                            className="font-score font-bold"
                            style={{ color: 'var(--accent-soft-text)' }}
                          >
                            {m.gameId === 'blitz31' ? s.secondaryLabel : s.total}
                          </span>
                        </div>
                      ))}
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenMatch(m.id)}
                      aria-label={`Partie ${m.title} fortsetzen`}
                      className="sb-btn-primary flex h-10 w-10 items-center justify-center shadow-xs"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMatch(m.id)}
                      aria-label={`Partie ${m.title} löschen`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-500 transition-colors hover:bg-rose-500/10"
                      style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
