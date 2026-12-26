import { ChevronRight, Trash2, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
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
    <div className="space-y-4 p-4">
      <header className="pt-1">
        <h1 className="text-2xl font-black">Spielverlauf</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Alle abgeschlossenen Partien mit Endstand, Verlaufsdiagramm & Revanche-Funktion.
        </p>
      </header>

      {finished.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Noch keine abgeschlossenen Partien. Beende eine Partie, um sie hier im Verlauf zu sehen.
        </div>
      ) : (
        <div className="space-y-3">
          {finished.map((m) => {
            const standings = getStandings(m);
            const winner = standings[0];
            const dateStr = new Date(m.finishedAt ?? m.updatedAt).toLocaleDateString('de-DE', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });
            return (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => onOpenMatch(m.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate text-base font-extrabold">{m.title}</span>
                    <span className="text-xs text-slate-400">{dateStr}</span>
                  </div>
                  {winner && (
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <Trophy className="h-3.5 w-3.5" />
                      <span>
                        Sieger: {winner.player.name} (
                        {m.gameId === 'blitz31' ? winner.secondaryLabel : `${winner.total} Pkt.`})
                      </span>
                    </div>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {standings.map((s) => (
                      <span
                        key={s.player.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold dark:bg-slate-800"
                      >
                        <PlayerAvatar name={s.player.name} color={s.player.color} size="xs" />
                        {s.player.name}: <strong>{m.gameId === 'blitz31' ? s.secondaryLabel : s.total}</strong>
                      </span>
                    ))}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => deleteMatch(m.id)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                    title="Löschen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMatch(m.id)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ChevronRight className="h-5 w-5" />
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
