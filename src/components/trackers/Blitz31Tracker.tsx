import { Flame, Heart, Skull, Sparkles, Trash2, Waves } from 'lucide-react';
import { useState } from 'react';
import { calcBlitz31State } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match } from '../../types/game';
import { PlayerAvatar } from '../common/PlayerAvatar';

export function Blitz31Tracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [selectedLosers, setSelectedLosers] = useState<string[]>([]);
  const [specialMode, setSpecialMode] = useState<'normal' | 'blitz31' | 'three_of_kind'>('normal');

  const startLives = match.config.blitzStartLives ?? 3;
  const blitzState = calcBlitz31State(match);
  const alivePlayers = match.players.filter((p) => blitzState[p.id]?.status !== 'out');

  const toggleLoser = (playerId: string) => {
    setSelectedLosers((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId],
    );
  };

  const commitNormalLoss = () => {
    if (selectedLosers.length === 0) return;
    const scores: Record<string, number> = {};
    for (const p of match.players) {
      scores[p.id] = selectedLosers.includes(p.id) ? -1 : 0;
    }
    addRound(match.id, {
      scores,
      meta: {
        blitz31: {
          eventType: 'normal',
          loserIds: selectedLosers,
        },
      },
    });
    setSelectedLosers([]);
  };

  const triggerSpecialWin = (winnerId: string, eventType: 'blitz31' | 'three_of_kind') => {
    const loserIds = alivePlayers.filter((p) => p.id !== winnerId).map((p) => p.id);
    const scores: Record<string, number> = {};
    for (const p of match.players) {
      scores[p.id] = loserIds.includes(p.id) ? -1 : 0;
    }
    addRound(match.id, {
      scores,
      meta: {
        blitz31: {
          eventType,
          winnerId,
          loserIds,
        },
      },
    });
    setSpecialMode('normal');
    setSelectedLosers([]);
  };

  return (
    <div className="space-y-4">
      {/* Visual Lives Grid */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {match.players.map((p) => {
          const st = blitzState[p.id];
          const isOut = st.status === 'out';
          const isSwimming = st.status === 'swimming';
          const isSelected = selectedLosers.includes(p.id);

          return (
            <button
              key={p.id}
              type="button"
              disabled={match.status !== 'active' || isOut}
              onClick={() => {
                if (specialMode === 'normal') {
                  toggleLoser(p.id);
                } else {
                  triggerSpecialWin(p.id, specialMode);
                }
              }}
              className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition active:scale-[0.98] ${
                isOut
                  ? 'border-slate-200 bg-slate-100/70 opacity-55 dark:border-slate-800 dark:bg-slate-900/40'
                  : specialMode !== 'normal'
                    ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-400/30 dark:border-amber-700 dark:bg-amber-950/30'
                    : isSelected
                      ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-500/30 dark:border-rose-500 dark:bg-rose-950/40'
                      : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <PlayerAvatar name={p.name} color={p.color} size="md" />
                <div>
                  <div className="font-bold">{p.name}</div>
                  <div className="mt-0.5 flex items-center gap-1">
                    {isOut ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400">
                        <Skull className="h-3.5 w-3.5" /> Ausgeschieden
                      </span>
                    ) : isSwimming ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-extrabold text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
                        <Waves className="h-3.5 w-3.5" /> Schwimmt!
                      </span>
                    ) : (
                      <div className="flex items-center gap-1">
                        {Array.from({ length: startLives }, (_, i) => (
                          <Heart
                            key={i}
                            className={`h-4 w-4 ${
                              i < st.lives
                                ? 'fill-rose-500 text-rose-500'
                                : 'text-slate-200 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {!isOut && match.status === 'active' && (
                <span
                  className={`rounded-xl px-2.5 py-1 text-xs font-extrabold ${
                    specialMode !== 'normal'
                      ? 'bg-amber-500 text-white'
                      : isSelected
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {specialMode !== 'normal'
                    ? 'Hat 31/30,5!'
                    : isSelected
                      ? '−1 Leben'
                      : 'Antippen'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Action Controls */}
      {match.status === 'active' && alivePlayers.length > 1 && (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          {specialMode === 'normal' ? (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tippe oben den/die <strong>Verlierer der Runde</strong> an oder wähle ein Sonderereignis:
              </p>
              <button
                type="button"
                disabled={selectedLosers.length === 0}
                onClick={commitNormalLoss}
                className="w-full rounded-xl bg-rose-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-35"
              >
                {selectedLosers.length > 0
                  ? `${selectedLosers.length} ${selectedLosers.length === 1 ? 'Spieler verliert' : 'Spieler verlieren'} 1 Leben`
                  : 'Verlierer oben antippen'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLosers([]);
                    setSpecialMode('blitz31');
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 py-2.5 text-xs font-extrabold text-amber-900 transition hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300"
                >
                  <Flame className="h-4 w-4" /> 31 / Feuer! (alle anderen −1)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLosers([]);
                    setSpecialMode('three_of_kind');
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-100 py-2.5 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300"
                >
                  <Sparkles className="h-4 w-4" /> 30,5 (3 Gleiche)
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                Tippe oben auf den Spieler, der{' '}
                {specialMode === 'blitz31' ? '31 / Feuer' : '30,5 (3 Gleiche)'} hat!
              </span>
              <button
                type="button"
                onClick={() => setSpecialMode('normal')}
                className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold dark:bg-slate-800"
              >
                Abbrechen
              </button>
            </div>
          )}
        </div>
      )}

      {/* Round Log */}
      {match.rounds.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-2 text-xs font-bold uppercase text-slate-400">Rundenprotokoll</h3>
          <div className="space-y-1.5">
            {[...match.rounds].reverse().map((r) => {
              const bm = r.meta?.blitz31;
              const losers = (bm?.loserIds ?? [])
                .map((id) => match.players.find((p) => p.id === id)?.name)
                .filter(Boolean);
              const winner = bm?.winnerId
                ? match.players.find((p) => p.id === bm.winnerId)?.name
                : undefined;
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-950/60"
                >
                  <div>
                    <span className="mr-2 font-bold text-slate-400">R{r.roundNumber}</span>
                    {bm?.eventType === 'blitz31' && winner && (
                      <span className="mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-extrabold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        🔥 {winner} (31)
                      </span>
                    )}
                    {bm?.eventType === 'three_of_kind' && winner && (
                      <span className="mr-1.5 rounded bg-indigo-100 px-1.5 py-0.5 font-extrabold text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
                        ✨ {winner} (30,5)
                      </span>
                    )}
                    <span className="text-slate-600 dark:text-slate-300">
                      −1 Leben: <strong>{losers.join(', ') || '–'}</strong>
                    </span>
                  </div>
                  {match.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => deleteRound(match.id, r.id)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                      title="Runde löschen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
