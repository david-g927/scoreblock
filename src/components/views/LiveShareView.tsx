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
import { QwixxTracker } from '../trackers/QwixxTracker';
import { RommeTracker } from '../trackers/RommeTracker';
import { SechsNimmtTracker } from '../trackers/SechsNimmtTracker';
import { SevenWondersTracker } from '../trackers/SevenWondersTracker';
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
      case 'qwixx':
        return <QwixxTracker match={ro} />;
      case 'sechsnimmt':
        return <SechsNimmtTracker match={ro} />;
      case 'sevenwonders':
        return <SevenWondersTracker match={ro} />;
      default:
        return <GeneralTracker match={ro} />;
    }
  };

  const standings = match ? getStandings(match) : [];
  const winner = standings[0];
  const supportsChart =
    match &&
    !['kniffel', 'qwixx', 'sevenwonders'].includes(match.gameId) &&
    match.customTemplate?.mode !== 'categories';

  return (
    <div className="min-h-dvh pb-10">
      <header className="sb-header-bar sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            aria-label="Zur ScoreBlock-Startseite"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display truncate text-base font-bold">
                {match?.title ?? `Live-Code ${normalizedCode}`}
              </h1>
              <span
                translate="no"
                className="font-score shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
              >
                {normalizedCode}
              </span>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              <Eye className="h-3 w-3" aria-hidden="true" /> Zuschauer-Ansicht
              {updatedAt && (
                <span>
                  ({new Intl.DateTimeFormat('de-DE', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  }).format(new Date(updatedAt))})
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {connected ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
            >
              <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" /> LIVE
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
            >
              <WifiOff className="h-3 w-3" aria-hidden="true" /> Sync
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            aria-label="Spielstand jetzt aktualisieren"
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="space-y-4 p-4">
        {loading && !match && (
          <div className="sb-surface p-10 text-center text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            Lade Live-Spielstand ({normalizedCode})…
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-300 bg-rose-500/10 p-6 text-center dark:border-rose-900/60">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{error}</p>
            <button
              type="button"
              onClick={onExit}
              className="sb-btn-primary mt-4 px-5 py-2.5 text-xs font-bold"
            >
              Zur Startseite
            </button>
          </div>
        )}

        {match && (
          <>
            {match.status === 'finished' && winner && (
              <div
                className="flex items-center gap-3 border p-4"
                style={{
                  backgroundColor: 'var(--gold-soft)',
                  borderColor: 'var(--gold-border)',
                  borderRadius: 'var(--radius-card)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl text-white"
                  style={{ backgroundColor: 'var(--gold)' }}
                >
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold" style={{ color: 'var(--gold)' }}>
                    Partie beendet – Sieger
                  </div>
                  <div className="font-display text-lg font-bold">
                    {winner.player.name}{' '}
                    <span className="font-score text-sm font-bold" style={{ color: 'var(--gold)' }}>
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

            <div className="tracker-shell">{renderReadOnlyBoard(match)}</div>

            {supportsChart && match.rounds.length > 0 && (
              <section className="space-y-2.5 pt-2">
                <h2 className="font-display text-base font-bold">Live-Verlaufsdiagramm</h2>
                <RoundChart match={match} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
