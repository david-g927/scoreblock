import { Play, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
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
    <div className="space-y-4 p-4">
      <header className="pt-1">
        <h1 className="text-2xl font-black">Laufende Partien</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Du kannst beliebig viele Spiele pausieren und jederzeit fortsetzen.
        </p>
      </header>

      {matches.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-500">Keine laufenden Partien.</p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            Neues Spiel starten
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => {
            const standings = getStandings(m);
            const updated = new Date(m.updatedAt).toLocaleString('de-DE', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={m.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => onOpenMatch(m.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-base font-extrabold">{m.title}</h2>
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        {m.rounds.length} Runden
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-400">Zuletzt aktiv: {updated}</div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {standings.map((s) => (
                        <div
                          key={s.player.id}
                          className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-1 text-xs dark:bg-slate-950"
                        >
                          <PlayerAvatar name={s.player.name} color={s.player.color} size="xs" />
                          <span className="font-semibold">{s.player.name}</span>
                          <span className="font-extrabold tabular-nums text-indigo-600 dark:text-indigo-400">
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
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs hover:bg-indigo-700"
                      title="Fortsetzen"
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMatch(m.id)}
                      className="flex h-9 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:bg-slate-800 dark:hover:bg-rose-950/40"
                      title="Löschen"
                    >
                      <Trash2 className="h-4 w-4" />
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
