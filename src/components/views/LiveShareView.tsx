import { ArrowLeft, Eye, Radio, RefreshCw, Trophy, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getStandings } from '../../engine/scoring';
import { fetchSharedMatch, getApiBase } from '../../services/api';
import type { Match } from '../../types/game';
import { RoundChart } from '../common/RoundChart';
import { ScoreboardHeader } from '../common/ScoreboardHeader';
import { Blitz31Tracker } from '../trackers/Blitz31Tracker';
import { CaboTracker } from '../trackers/CaboTracker';
import { CategoryTracker } from '../trackers/CategoryTracker';
import { DoppelkopfTracker } from '../trackers/DoppelkopfTracker';
import { Flip7Tracker } from '../trackers/Flip7Tracker';
import { GeneralTracker } from '../trackers/GeneralTracker';
import { KniffelTracker } from '../trackers/KniffelTracker';
import { Phase10Tracker } from '../trackers/Phase10Tracker';
import { RommeTracker } from '../trackers/RommeTracker';
import { SkatTracker } from '../trackers/SkatTracker';
import { SkipBoTracker } from '../trackers/SkipBoTracker';
import { SkyjoTracker } from '../trackers/SkyjoTracker';
import { UnoTracker } from '../trackers/UnoTracker';
import { WizardTracker } from '../trackers/WizardTracker';

interface LiveShareViewProps {
  code: string;
  onExit: () => void;
}

export function LiveShareView({ code, onExit }: LiveShareViewProps) {
  const normalizedCode = code.trim().toUpperCase();
  const [match, setMatch] = useState<Match | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    try {
      const data = await fetchSharedMatch(normalizedCode);
      setMatch(data.match);
      setUpdatedAt(data.updatedAt ?? data.match.updatedAt);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Spielstand nicht gefunden');
    } finally {
      setLoading(false);
    }
  }, [normalizedCode]);

  useEffect(() => {
    let cancelled = false;

    const fetchInitial = async () => {
      try {
        const data = await fetchSharedMatch(normalizedCode);
        if (cancelled) return;
        setMatch(data.match);
        setUpdatedAt(data.updatedAt ?? data.match.updatedAt);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Spielstand nicht gefunden');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchInitial();

    const streamUrl = `${getApiBase()}/shares/${encodeURIComponent(normalizedCode)}/stream`;
    let es: EventSource | null = null;
    try {
      es = new EventSource(streamUrl);
      es.onopen = () => setConnected(true);
      es.addEventListener('update', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as {
            match: Match;
            updatedAt?: string;
          };
          setMatch(parsed.match);
          setUpdatedAt(parsed.updatedAt ?? parsed.match.updatedAt);
          setError(null);
          setLoading(false);
          setConnected(true);
        } catch {
          // ignore malformed SSE event
        }
      });
      es.addEventListener('revoked', () => {
        setConnected(false);
        setError('Die Live-Freigabe wurde vom Host beendet.');
        es?.close();
      });
      es.onerror = () => {
        setConnected(false);
      };
    } catch {
      // EventSource not available; polling fallback handles updates
    }

    // Light polling fallback every 15s in case SSE reconnects slowly on mobile networks
    const poll = window.setInterval(() => {
      void loadSnapshot();
    }, 15_000);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      es?.close();
    };
  }, [normalizedCode, loadSnapshot]);

  const renderReadOnlyBoard = (m: Match) => {
    // Setting status='finished' disables all edit/add controls cleanly in every tracker
    const ro: Match = { ...m, status: 'finished' };
    if (ro.customTemplate?.mode === 'categories') return <CategoryTracker match={ro} />;
    switch (ro.gameId) {
      case 'flip7':
        return <Flip7Tracker match={ro} />;
      case 'cabo':
        return <CaboTracker match={ro} />;
      case 'wizard':
        return <WizardTracker match={ro} />;
      case 'kniffel':
        return <KniffelTracker match={ro} />;
      case 'skyjo':
        return <SkyjoTracker match={ro} />;
      case 'phase10':
        return <Phase10Tracker match={ro} />;
      case 'uno':
        return <UnoTracker match={ro} />;
      case 'romme':
        return <RommeTracker match={ro} />;
      case 'doppelkopf':
        return <DoppelkopfTracker match={ro} />;
      case 'skat':
        return <SkatTracker match={ro} />;
      case 'skipbo':
        return <SkipBoTracker match={ro} />;
      case 'blitz31':
        return <Blitz31Tracker match={ro} />;
      default:
        return <GeneralTracker match={ro} />;
    }
  };

  const standings = match ? getStandings(match) : [];
  const winner = standings[0];
  const supportsChart =
    match && match.gameId !== 'kniffel' && match.customTemplate?.mode !== 'categories';

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            title="Zur ScoreBlock-Startseite"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-extrabold">
                {match?.title ?? `Live-Code ${normalizedCode}`}
              </h1>
              <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
                {normalizedCode}
              </span>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Eye className="h-3 w-3" /> Zuschauer-Ansicht (schreibgeschützt)
              {updatedAt && (
                <span>
                  · Stand{' '}
                  {new Date(updatedAt).toLocaleTimeString('de-DE', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {connected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Radio className="h-3 w-3 animate-pulse" /> LIVE
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 dark:bg-slate-800">
              <WifiOff className="h-3 w-3" /> Sync
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            title="Jetzt aktualisieren"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="space-y-4 p-4">
        {loading && !match && (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Lade Live-Spielstand ({normalizedCode})...
          </div>
        )}

        {error && (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{error}</p>
            <button
              type="button"
              onClick={onExit}
              className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
            >
              Zur Startseite
            </button>
          </div>
        )}

        {match && (
          <>
            {match.status === 'finished' && winner && (
              <div className="flex items-center gap-3 rounded-3xl border border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 p-4 dark:border-amber-700/60 dark:from-amber-950/40 dark:to-orange-950/30">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-white">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase text-amber-700 dark:text-amber-400">
                    Partie beendet – Sieger
                  </div>
                  <div className="text-lg font-black">
                    {winner.player.name}{' '}
                    <span className="text-sm font-bold text-amber-700 dark:text-amber-300">
                      (
                      {match.gameId === 'blitz31'
                        ? winner.secondaryLabel
                        : `${winner.total} Pkt.`}
                      )
                    </span>
                  </div>
                </div>
              </div>
            )}

            <ScoreboardHeader match={match} />

            {renderReadOnlyBoard(match)}

            {supportsChart && match.rounds.length > 0 && (
              <section className="space-y-2 pt-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Live-Verlaufsdiagramm
                </h2>
                <RoundChart match={match} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
