import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  Dices,
  Download,
  LineChart,
  MoreHorizontal,
  Radio,
  RotateCcw,
  Share2,
  Sun,
  Trophy,
  Undo2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PLAYER_COLORS } from '../../data/games';
import { getStandings, isMatchTargetTriggered } from '../../engine/scoring';
import { buildMatchCsv, formatMatchSummaryText } from '../../engine/summary';
import { useWakeLock } from '../../hooks/useWakeLock';
import { getShareForMatch } from '../../services/api';
import { useStore } from '../../store/useStore';
import { GameRulesModal } from '../common/GameRulesModal';
import { Modal } from '../common/Modal';
import { RoundChart } from '../common/RoundChart';
import { ScoreboardHeader } from '../common/ScoreboardHeader';
import { ShareMatchModal } from '../common/ShareMatchModal';
import { TableToolsModal } from '../common/TableToolsModal';
import { TouchNumberInput } from '../common/TouchNumberInput';
import { useToast } from '../../store/useToast';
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

interface MatchViewProps {
  matchId: string;
  onBack: () => void;
  onRematch: (newMatchId: string) => void;
}

export function MatchView({ matchId, onBack, onRematch }: MatchViewProps) {
  const match = useStore((s) => s.matches.find((m) => m.id === matchId));
  const savedPlayers = useStore((s) => s.players);
  const addPlayer = useStore((s) => s.addPlayer);
  const addPlayerToMatch = useStore((s) => s.addPlayerToMatch);
  const renameMatch = useStore((s) => s.renameMatch);
  const updateMatchConfig = useStore((s) => s.updateMatchConfig);
  const setDealerIndex = useStore((s) => s.setDealerIndex);
  const undoLastRound = useStore((s) => s.undoLastRound);
  const finishMatch = useStore((s) => s.finishMatch);
  const reopenMatch = useStore((s) => s.reopenMatch);
  const rotateDealer = useStore((s) => s.rotateDealer);
  const createMatch = useStore((s) => s.createMatch);
  const wakeLockPref = useStore((s) => s.wakeLockEnabled);
  const showToast = useToast((s) => s.show);

  const [keepAwake, setKeepAwake] = useState(wakeLockPref);
  const [chartOpen, setChartOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [targetDraft, setTargetDraft] = useState('');
  const [newPlayerName, setNewPlayerName] = useState('');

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
    showToast('Revanche gestartet!');
    onRematch(next.id);
  };

  const handleCopySummary = async () => {
    const text = formatMatchSummaryText(match);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Ergebnis für WhatsApp / Chat kopiert!');
    } catch {
      showToast('Kopieren fehlgeschlagen', 'info');
    }
  };

  const handleDownloadCsv = () => {
    const csv = buildMatchCsv(match);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${match.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'scoreblock'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV-Datei heruntergeladen');
  };

  const openOptionsModal = () => {
    setTitleDraft(match.title);
    setTargetDraft(match.config.targetScore ? String(match.config.targetScore) : '');
    setNewPlayerName('');
    setOptionsOpen(true);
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
      case 'qwixx':
        return <QwixxTracker match={match} />;
      case 'sechsnimmt':
        return <SechsNimmtTracker match={match} />;
      case 'sevenwonders':
        return <SevenWondersTracker match={match} />;
      default:
        return <GeneralTracker match={match} />;
    }
  };

  const supportsChart =
    !['kniffel', 'qwixx', 'sevenwonders'].includes(match.gameId) &&
    match.customTemplate?.mode !== 'categories';

  const joinableSavedPlayers = savedPlayers.filter(
    (sp) => !match.players.some((mp) => mp.id === sp.id),
  );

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

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label={shareCode ? `Live geteilt mit Code ${shareCode}` : 'Spielstand live teilen'}
            title={shareCode ? `Live geteilt (${shareCode})` : 'Spielstand live teilen'}
            className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors sm:h-10"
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

          <button
            type="button"
            onClick={() => setToolsOpen(true)}
            aria-label="Spieltisch-Werkzeuge öffnen"
            title="Würfel, Startspieler & Timer"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          >
            <Dices className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-label="Kurzregeln & Punkte-Spickzettel öffnen"
            title="Kurzregeln & Wertung"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </button>

          {supportsChart && (
            <button
              type="button"
              onClick={() => setChartOpen(true)}
              aria-label="Verlaufsdiagramm öffnen"
              title="Verlaufsdiagramm"
              className="hidden h-10 w-10 items-center justify-center rounded-xl transition-colors sm:flex"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
            >
              <LineChart className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {match.status === 'active' && match.rounds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                undoLastRound(match.id);
                showToast('Letzte Runde rückgängig gemacht', 'info');
              }}
              aria-label="Letzte Runde rückgängig machen"
              title="Letzte Runde rückgängig"
              className="hidden h-10 w-10 items-center justify-center rounded-xl transition-colors sm:flex"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={openOptionsModal}
            aria-label="Weitere Partie-Optionen"
            title="Optionen, Spieler & Export"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          {match.status === 'active' ? (
            <button
              type="button"
              onClick={() => {
                finishMatch(match.id);
                showToast('Partie abgeschlossen!');
              }}
              aria-label="Partie beenden"
              className="sb-btn-primary flex h-9 items-center gap-1.5 px-2.5 text-xs font-bold sm:h-10 sm:px-3"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Beenden</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => reopenMatch(match.id)}
              className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold sm:h-10 sm:px-3"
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
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" /> Ergebnis kopieren
              </button>
              <button
                type="button"
                onClick={handleRematch}
                className="sb-btn-primary px-4 py-2.5 text-xs font-bold"
              >
                Revanche starten
              </button>
            </div>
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
              onClick={() => {
                finishMatch(match.id);
                showToast('Partie abgeschlossen!');
              }}
              className="sb-btn-primary px-3.5 py-1.5 text-xs font-bold"
            >
              Partie abschließen
            </button>
          </div>
        )}

        <ScoreboardHeader
          match={match}
          onRotateDealer={() => {
            rotateDealer(match.id);
            showToast('Geber weitergeschaltet', 'info');
          }}
        />

        <div className="tracker-shell">{renderTracker()}</div>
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

      {/* Tabletop Tools Modal */}
      <TableToolsModal
        open={toolsOpen}
        onClose={() => setToolsOpen(false)}
        players={match.players}
        onApplyStarterAsDealer={(idx) => {
          setDealerIndex(match.id, idx - match.rounds.length);
          showToast(`${match.players[idx]?.name ?? 'Spieler'} als aktueller Geber gesetzt`);
        }}
      />

      {/* Per-Game Rules Modal */}
      <GameRulesModal open={rulesOpen} match={match} onClose={() => setRulesOpen(false)} />

      {/* Match Options, Late Join & Export Modal */}
      <Modal
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title="Partie-Optionen & Export"
        subtitle={match.title}
      >
        <div className="space-y-5">
          {/* Quick Actions (mobile-accessible chart, undo, wake lock) */}
          <div className="grid grid-cols-2 gap-2">
            {supportsChart && (
              <button
                type="button"
                onClick={() => {
                  setOptionsOpen(false);
                  setChartOpen(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <LineChart className="h-4 w-4" aria-hidden="true" /> Verlaufsdiagramm
              </button>
            )}
            {match.status === 'active' && match.rounds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  undoLastRound(match.id);
                  setOptionsOpen(false);
                  showToast('Letzte Runde rückgängig gemacht', 'info');
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" /> Runde zurück
              </button>
            )}
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <ClipboardCopy className="h-4 w-4" aria-hidden="true" /> Text / WhatsApp
            </button>
            {supportsChart && match.rounds.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <Download className="h-4 w-4" aria-hidden="true" /> CSV Export
              </button>
            )}
          </div>

          {wake.supported && match.status === 'active' && (
            <label
              className="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span className="flex items-center gap-2">
                <Sun className="h-4 w-4" style={{ color: 'var(--gold)' }} aria-hidden="true" />
                Bildschirm am Tisch wach halten
              </span>
              <input
                type="checkbox"
                checked={keepAwake}
                onChange={(e) => setKeepAwake(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          )}

          {/* Rename & Target */}
          <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <label htmlFor="rename-match-input" className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Partiename
              </label>
              <div className="flex gap-2">
                <input
                  id="rename-match-input"
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="sb-input flex-1 px-3 py-2 text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() => {
                    renameMatch(match.id, titleDraft);
                    showToast('Partiename aktualisiert');
                  }}
                  className="sb-btn-primary px-3.5 py-2 text-xs font-bold"
                >
                  Speichern
                </button>
              </div>
            </div>

            {supportsChart && match.gameId !== 'wizard' && match.gameId !== 'blitz31' && (
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="edit-target-score" className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Zielpunktzahl (leer = kein Limit)
                </label>
                <div className="flex items-center gap-1.5">
                  <TouchNumberInput
                    id="edit-target-score"
                    label="Zielpunktzahl"
                    align="right"
                    value={targetDraft ? Number(targetDraft) : null}
                    onChange={(n) => setTargetDraft(n && n > 0 ? String(n) : '')}
                    placeholder="–"
                    className="sb-input font-score w-24 px-2.5 py-1.5 text-right text-sm font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateMatchConfig(match.id, {
                        targetScore: targetDraft ? Number(targetDraft) : undefined,
                      });
                      showToast('Zielpunktzahl gespeichert');
                    }}
                    className="rounded-xl border px-3 py-1.5 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    OK
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Add late-joining player */}
          {match.status === 'active' &&
            !['doppelkopf', 'skat', 'wizard'].includes(match.gameId) && (
              <div className="space-y-2.5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="text-xs font-bold">Spieler nachträglich hinzufügen</div>
                {joinableSavedPlayers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {joinableSavedPlayers.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          addPlayerToMatch(match.id, {
                            id: sp.id,
                            name: sp.name,
                            color: sp.color,
                          });
                          showToast(`${sp.name} zur Partie hinzugefügt`);
                        }}
                        className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--bg-surface-muted)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: sp.color }}
                        />
                        + {sp.name}
                      </button>
                    ))}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newPlayerName.trim();
                    if (!trimmed) return;
                    const color =
                      PLAYER_COLORS[match.players.length % PLAYER_COLORS.length];
                    const profile = addPlayer(trimmed, color);
                    addPlayerToMatch(match.id, {
                      id: profile.id,
                      name: profile.name,
                      color: profile.color,
                    });
                    setNewPlayerName('');
                    showToast(`${profile.name} zur Partie hinzugefügt`);
                  }}
                  className="flex gap-2"
                >
                  <label htmlFor="late-player-input" className="sr-only">
                    Neuen Spieler hinzufügen
                  </label>
                  <input
                    id="late-player-input"
                    type="text"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    placeholder="Neuen Spieler einsteigen lassen…"
                    className="sb-input flex-1 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={!newPlayerName.trim()}
                    className="sb-btn-primary flex items-center gap-1 px-3 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Einsteigen
                  </button>
                </form>
              </div>
            )}
        </div>
      </Modal>
    </div>
  );
}
