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
        <p className="text-sm text-slate-500">Partie nicht gefunden.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white"
        >
          Zurück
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
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold">{match.title}</h1>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {match.status === 'finished' ? 'Abgeschlossen' : 'Läuft'} · {match.players.length}{' '}
              Spieler
              {supportsChart ? ` · ${match.rounds.length} Runden` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {wake.supported && match.status === 'active' && (
            <button
              type="button"
              onClick={() => setKeepAwake((v) => !v)}
              title={keepAwake ? 'Display bleibt wach' : 'Display-Sperre normal'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                wake.locked
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
              }`}
            >
              <Sun className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            title={shareCode ? `Live geteilt (${shareCode})` : 'Spielstand live teilen'}
            className={`flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition ${
              shareCode
                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {shareCode ? <Radio className="h-4 w-4 animate-pulse" /> : <Share2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{shareCode ? shareCode : 'Teilen'}</span>
          </button>

          {supportsChart && (
            <button
              type="button"
              onClick={() => setChartOpen(true)}
              title="Verlaufsdiagramm"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <LineChart className="h-4 w-4" />
            </button>
          )}

          {match.status === 'active' && match.rounds.length > 0 && (
            <button
              type="button"
              onClick={() => undoLastRound(match.id)}
              title="Letzte Runde rückgängig"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <Undo2 className="h-4 w-4" />
            </button>
          )}

          {match.status === 'active' ? (
            <button
              type="button"
              onClick={() => finishMatch(match.id)}
              className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span className="hidden sm:inline">Beenden</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => reopenMatch(match.id)}
              className="flex items-center gap-1 rounded-xl bg-slate-200 px-3 py-2 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Öffnen
            </button>
          )}
        </div>
      </header>

      <div className="space-y-4 p-4">
        {/* Finished Winner Banner */}
        {match.status === 'finished' && winner && (
          <div className="flex flex-col gap-3 rounded-3xl border border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 p-4 dark:border-amber-700/60 dark:from-amber-950/40 dark:to-orange-950/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  Sieger der Partie
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white">
                  {winner.player.name}{' '}
                  <span className="text-base font-bold text-amber-700 dark:text-amber-300">
                    ({match.gameId === 'blitz31' ? winner.secondaryLabel : `${winner.total} Pkt.`})
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRematch}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700"
            >
              Revanche starten
            </button>
          </div>
        )}

        {/* Target Reached Hint Banner */}
        {match.status === 'active' && targetStatus.triggered && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
              <Trophy className="h-4 w-4 text-emerald-600" />
              <span>{targetStatus.reason}</span>
            </div>
            <button
              type="button"
              onClick={() => finishMatch(match.id)}
              className="rounded-xl bg-emerald-600 px-3 py-1.5 font-extrabold text-white"
            >
              Partie abschließen
            </button>
          </div>
        )}

        {/* Live Standings Header */}
        <ScoreboardHeader match={match} onRotateDealer={() => rotateDealer(match.id)} />

        {/* Game-Specific Tracker */}
        {renderTracker()}
      </div>

      {/* Progression Chart Modal */}
      <Modal
        open={chartOpen}
        onClose={() => setChartOpen(false)}
        wide
        title="Rundenverlauf"
        subtitle={match.title}
      >
        <RoundChart match={match} />
      </Modal>

      {/* Live Share Modal */}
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
