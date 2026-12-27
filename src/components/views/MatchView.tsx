import {
  ArrowLeft,
  CheckCircle2,
  LineChart,
  Radio,
  RotateCcw,
  Share2,
  Sun,
  Trophy,
  Undo2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getStandings, isMatchTargetTriggered } from '../../engine/scoring';
import { useWakeLock } from '../../hooks/useWakeLock';
import { getShareForMatch } from '../../services/api';
import { useStore } from '../../store/useStore';
import { Modal } from '../common/Modal';
import { RoundChart } from '../common/RoundChart';
import { ScoreboardHeader } from '../common/ScoreboardHeader';
import { ShareMatchModal } from '../common/ShareMatchModal';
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

interface MatchViewProps {
  matchId: string;
  onBack: () => void;
  onRematch: (newMatchId: string) => void;
}

export function MatchView({ matchId, onBack, onRematch }: MatchViewProps) {
  const match = useStore((s) => s.matches.find((m) => m.id === matchId));
  const undoLastRound = useStore((s) => s.undoLastRound);
  const finishMatch = useStore((s) => s.finishMatch);
  const reopenMatch = useStore((s) => s.reopenMatch);
  const rotateDealer = useStore((s) => s.rotateDealer);
  const createMatch = useStore((s) => s.createMatch);
  const wakeLockPref = useStore((s) => s.wakeLockEnabled);

  const [keepAwake, setKeepAwake] = useState(wakeLockPref);
  const [chartOpen, setChartOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareState, setShareState] = useState<{ matchId: string; code: string | null }>({
    matchId,
    code: null,
  });
  const shareCode = shareState.matchId === matchId ? shareState.code : null;

  useEffect(() => {
    let cancelled = false;
    void getShareForMatch(matchId).then((code) => {
      if (!cancelled) setShareState({ matchId, code });
    });
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  const wake = useWakeLock(Boolean(match && match.status === 'active' && keepAwake));

  if (!match) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Partie nicht gefunden.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="sb-btn-primary mt-4 px-5 py-2.5 text-sm font-bold"
        >
          Zurück zur Übersicht
        </button>
      </div>
    );
  }

  const targetStatus = isMatchTargetTriggered(match);
  const standings = getStandings(match);
  const winner = standings[0];

  const handleRematch = () => {
    const next = createMatch({
      gameId: match.gameId,
      title: match.title,
      players: match.players,
      config: match.config,
      customTemplate: match.customTemplate,
      dealerIndex: (match.dealerIndex + 1) % Math.max(1, match.players.length),
    });
    onRematch(next.id);
  };

  const renderTracker = () => {
    if (match.customTemplate?.mode === 'categories') {
      return <CategoryTracker match={match} />;
    }
    switch (match.gameId) {
      case 'flip7':
        return <Flip7Tracker match={match} />;
      case 'cabo':
        return <CaboTracker match={match} />;
      case 'wizard':
        return <WizardTracker match={match} />;
      case 'kniffel':
        return <KniffelTracker match={match} />;
      case 'skyjo':
        return <SkyjoTracker match={match} />;
      case 'phase10':
        return <Phase10Tracker match={match} />;
      case 'uno':
        return <UnoTracker match={match} />;
      case 'romme':
        return <RommeTracker match={match} />;
      case 'doppelkopf':
        return <DoppelkopfTracker match={match} />;
      case 'skat':
        return <SkatTracker match={match} />;
      case 'skipbo':
        return <SkipBoTracker match={match} />;
      case 'blitz31':
        return <Blitz31Tracker match={match} />;
      default:
        return <GeneralTracker match={match} />;
    }
  };

  const supportsChart =
    match.gameId !== 'kniffel' && match.customTemplate?.mode !== 'categories';

  return (
    <div className="min-h-dvh pb-10">
      <header className="sb-header-bar sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Zurück"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display truncate text-base font-bold">{match.title}</h1>
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {match.status === 'finished' ? 'Abgeschlossen' : 'Aktiv'}, {match.players.length}{' '}
              Spieler
              {supportsChart ? `, ${match.rounds.length} Runden` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {wake.supported && match.status === 'active' && (
            <button
              type="button"
              onClick={() => setKeepAwake((v) => !v)}
              aria-label={keepAwake ? 'Bildschirm-Wachhalten ausschalten' : 'Bildschirm wach halten'}
              title={keepAwake ? 'Display bleibt wach' : 'Display-Sperre normal'}
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
              style={{
                backgroundColor: wake.locked ? 'var(--gold-soft)' : 'var(--bg-surface-muted)',
                color: wake.locked ? 'var(--gold)' : 'var(--text-muted)',
              }}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label={shareCode ? `Live geteilt mit Code ${shareCode}` : 'Spielstand live teilen'}
            title={shareCode ? `Live geteilt (${shareCode})` : 'Spielstand live teilen'}
            className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors"
            style={{
              backgroundColor: shareCode ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
              color: shareCode ? 'var(--accent-soft-text)' : 'var(--text-primary)',
            }}
          >
            {shareCode ? (
              <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline" translate="no">
              {shareCode ? shareCode : 'Teilen'}
            </span>
          </button>

          {supportsChart && (
            <button
              type="button"
              onClick={() => setChartOpen(true)}
              aria-label="Verlaufsdiagramm öffnen"
              title="Verlaufsdiagramm"
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
            >
              <LineChart className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {match.status === 'active' && match.rounds.length > 0 && (
            <button
              type="button"
              onClick={() => undoLastRound(match.id)}
              aria-label="Letzte Runde rückgängig machen"
              title="Letzte Runde rückgängig"
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {match.status === 'active' ? (
            <button
              type="button"
              onClick={() => finishMatch(match.id)}
              aria-label="Partie beenden"
              className="sb-btn-primary flex h-10 items-center gap-1.5 px-3 text-xs font-bold"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Beenden</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => reopenMatch(match.id)}
              className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Öffnen
            </button>
          )}
        </div>
      </header>

      <div className="space-y-4 p-4">
        {match.status === 'finished' && winner && (
          <div
            className="flex flex-col gap-3 border p-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              backgroundColor: 'var(--gold-soft)',
              borderColor: 'var(--gold-border)',
              borderRadius: 'var(--radius-card)',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: 'var(--gold)' }}
              >
                <Trophy className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--gold)' }}>
                  Sieger der Partie
                </div>
                <div className="font-display text-xl font-bold">
                  {winner.player.name}{' '}
                  <span className="font-score text-base font-bold" style={{ color: 'var(--gold)' }}>
                    ({match.gameId === 'blitz31' ? winner.secondaryLabel : `${winner.total} Pkt.`})
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRematch}
              className="sb-btn-primary px-4 py-2.5 text-xs font-bold"
            >
              Revanche starten
            </button>
          </div>
        )}

        {match.status === 'active' && targetStatus.triggered && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 border p-3.5 text-xs"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              borderRadius: 'var(--radius-card)',
              color: 'var(--accent-soft-text)',
            }}
          >
            <div className="flex items-center gap-2 font-bold">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>{targetStatus.reason}</span>
            </div>
            <button
              type="button"
              onClick={() => finishMatch(match.id)}
              className="sb-btn-primary px-3.5 py-1.5 text-xs font-bold"
            >
              Partie abschließen
            </button>
          </div>
        )}

        <ScoreboardHeader match={match} onRotateDealer={() => rotateDealer(match.id)} />

        {renderTracker()}
      </div>

      <Modal
        open={chartOpen}
        onClose={() => setChartOpen(false)}
        wide
        title="Rundenverlauf"
        subtitle={match.title}
      >
        <RoundChart match={match} />
      </Modal>

      <ShareMatchModal
        open={shareOpen}
        match={match}
        existingCode={shareCode}
        onCodeChange={(code) => setShareState({ matchId, code })}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
