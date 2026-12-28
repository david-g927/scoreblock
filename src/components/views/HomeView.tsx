import {
  ArrowRight,
  Dices,
  Edit2,
  Eye,
  LogIn,
  Palette,
  Play,
  Plus,
  Search,
  Sparkles,
  Table2,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { BUILT_IN_GAMES } from '../../data/games';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { CustomTemplate, DesignStyle } from '../../types/game';
import { AuthModal } from '../common/AuthModal';
import { GameIcon } from '../common/GameIcon';
import { TableToolsModal } from '../common/TableToolsModal';
import { TemplateEditorModal } from '../setup/TemplateEditorModal';

interface HomeViewProps {
  onSelectGame: (gameId: string, customTemplate?: CustomTemplate) => void;
  onOpenMatch: (matchId: string) => void;
  onOpenLiveCode: (code: string) => void;
}

const STYLE_CYCLE: DesignStyle[] = ['tabletop', 'studio', 'arcade'];
const STYLE_LABELS: Record<DesignStyle, string> = {
  tabletop: 'Spieltisch',
  studio: 'Studio',
  arcade: 'Spieleabend',
};

export function HomeView({ onSelectGame, onOpenMatch, onOpenLiveCode }: HomeViewProps) {
  const matches = useStore((s) => s.matches);
  const customTemplates = useStore((s) => s.customTemplates);
  const deleteTemplate = useStore((s) => s.deleteTemplate);
  const designStyle = useStore((s) => s.designStyle);
  const setDesignStyle = useStore((s) => s.setDesignStyle);
  const authUser = useStore((s) => s.authUser);

  const [query, setQuery] = useState('');
  const [liveCodeInput, setLiveCodeInput] = useState('');
  const [filter, setFilter] = useState<'all' | 'karten' | 'stich' | 'wuerfel' | 'custom'>('all');
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<CustomTemplate | undefined>(undefined);

  const activeMatches = matches.filter((m) => m.status === 'active');
  const generalGame = BUILT_IN_GAMES.find((g) => g.id === 'general')!;
  const specializedGames = BUILT_IN_GAMES.filter((g) => g.id !== 'general');

  const q = query.trim().toLowerCase();
  const filteredGames = specializedGames.filter((g) => {
    if (filter === 'custom') return false;
    if (filter !== 'all' && g.category !== filter) return false;
    if (!q) return true;
    return (
      g.name.toLowerCase().includes(q) ||
      g.subtitle.toLowerCase().includes(q) ||
      g.badge.toLowerCase().includes(q)
    );
  });

  const filteredTemplates = customTemplates.filter((t) => {
    if (filter !== 'all' && filter !== 'custom') return false;
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      (t.description?.toLowerCase().includes(q) ?? false)
    );
  });

  const cycleDesignStyle = () => {
    const idx = STYLE_CYCLE.indexOf(designStyle);
    const next = STYLE_CYCLE[(idx + 1) % STYLE_CYCLE.length];
    setDesignStyle(next);
  };

  return (
    <div className="space-y-7 px-4 py-5">
      {/* Brand Header */}
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Table2 className="h-5 w-5" strokeWidth={2.3} />
            </span>
            <div className="min-w-0">
              <h1 className="font-display truncate text-2xl font-bold tracking-tight" translate="no">
                ScoreBlock
              </h1>
              <p className="truncate text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Punktezettel für deinen Spieltisch
              </p>
            </div>
          </div>

          {authUser ? (
            <span
              title={`Angemeldet als ${authUser.username}`}
              className="flex h-10 max-w-[130px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-soft-text)',
              }}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{authUser.username}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label="Anmelden oder Konto erstellen"
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Anmelden</span>
            </button>
          )}
        </div>

        {/* Secondary Quick Actions Row (fits every phone cleanly) */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setToolsOpen(true)}
            aria-label="Spieltisch-Werkzeuge öffnen (Würfel, Timer, Münze)"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Tools</span>
          </button>

          <button
            type="button"
            onClick={cycleDesignStyle}
            aria-label={`Design wechseln (aktuell ${STYLE_LABELS[designStyle]})`}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Palette className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span className="truncate">{STYLE_LABELS[designStyle]}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingTpl(undefined);
              setTplModalOpen(true);
            }}
            className="sb-btn-primary flex h-10 items-center justify-center gap-1.5 px-2.5 text-xs font-bold shadow-xs"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Vorlage</span>
          </button>
        </div>
      </header>

      {/* Active Matches Quick Resume */}
      {activeMatches.length > 0 && (
        <section aria-labelledby="resume-heading" className="space-y-2.5">
          <h2 id="resume-heading" className="font-display text-base font-bold">
            Laufende Partien ({activeMatches.length})
          </h2>
          <div className="score-table-scroll flex gap-3 overflow-x-auto pb-1">
            {activeMatches.slice(0, 6).map((m) => {
              const leader = getStandings(m)[0];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m.id)}
                  className="sb-surface flex min-w-[235px] flex-col justify-between p-3.5 text-left transition-transform active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <GameIcon
                        gameId={m.gameId}
                        customColor={m.customTemplate?.color}
                        size="sm"
                      />
                      <span className="truncate text-sm font-bold">{m.title}</span>
                    </div>
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    </span>
                  </div>
                  <div
                    className="mt-3 flex items-center justify-between text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span>
                      {m.players.length} Spieler, Runde {m.rounds.length}
                    </span>
                    {leader && (
                      <span className="font-score truncate font-bold" style={{ color: 'var(--text-primary)' }}>
                        {leader.player.name} ({leader.total})
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Hero: Universal Scorepad + Live Spectator Code */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => onSelectGame(generalGame.id)}
          className="group relative flex w-full items-center justify-between overflow-hidden border p-5 text-left transition-transform active:scale-[0.99]"
          style={{
            background: 'var(--hero-bg)',
            borderColor: 'var(--hero-border)',
            borderRadius: 'var(--radius-card)',
            color: 'var(--hero-fg)',
            boxShadow: 'var(--shadow-elevated)',
          }}
        >
          {/* Subtle ruled-scorepad background motif */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 top-0 h-full w-44 opacity-12"
            viewBox="0 0 180 140"
            fill="none"
          >
            <line x1="16" y1="30" x2="170" y2="30" stroke="currentColor" strokeWidth="1.5" />
            <line x1="16" y1="58" x2="170" y2="58" stroke="currentColor" strokeWidth="1.5" />
            <line x1="16" y1="86" x2="170" y2="86" stroke="currentColor" strokeWidth="1.5" />
            <line x1="16" y1="114" x2="170" y2="114" stroke="currentColor" strokeWidth="1.5" />
            <line x1="66" y1="12" x2="66" y2="132" stroke="currentColor" strokeWidth="1.5" />
            <line x1="118" y1="12" x2="118" y2="132" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <div className="relative z-10 max-w-[78%] space-y-1.5">
            <h2 className="font-display text-xl font-bold tracking-tight">
              {generalGame.name}
            </h2>
            <p className="text-sm leading-snug" style={{ color: 'var(--hero-muted)' }}>
              {generalGame.subtitle}
            </p>
            <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold">
              Neuen Block öffnen
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>

          <div
            aria-hidden="true"
            className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs transition-transform group-hover:scale-105"
          >
            <Table2 className="h-6 w-6" />
          </div>
        </button>

        {/* Live Share Code Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cleaned = liveCodeInput.replace(/\s+/g, '').toUpperCase();
            if (cleaned.length >= 6) {
              onOpenLiveCode(cleaned.slice(0, 6));
              setLiveCodeInput('');
            }
          }}
          className="sb-surface flex items-center gap-2.5 p-2.5"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
          >
            <Eye className="h-4 w-4" />
          </span>
          <label htmlFor="live-code-input" className="sr-only">
            Live-Spielstand-Code eingeben
          </label>
          <input
            id="live-code-input"
            name="liveCode"
            type="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={7}
            value={liveCodeInput}
            onChange={(e) => setLiveCodeInput(e.target.value.toUpperCase())}
            placeholder="Live-Code eingeben (z.B. K7M9P2)…"
            className="font-score min-w-0 flex-1 bg-transparent text-sm font-semibold tracking-wider uppercase outline-none placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            type="submit"
            disabled={liveCodeInput.replace(/\s+/g, '').length < 6}
            className="sb-btn-primary shrink-0 px-4 py-2 text-xs font-bold disabled:opacity-40"
          >
            Live ansehen
          </button>
        </form>
      </section>

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <label htmlFor="game-search" className="sr-only">
            Spiel suchen
          </label>
          <input
            id="game-search"
            name="search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Spiel suchen (z.B. Flip 7, Cabo, Wizard, Doppelkopf)…"
            className="sb-input w-full py-3 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="score-table-scroll flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['all', 'Alle Spiele'],
              ['karten', 'Kartenspiele'],
              ['stich', 'Stichspiele'],
              ['wuerfel', 'Würfel'],
              ['custom', `Eigene (${customTemplates.length})`],
            ] as const
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className="shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Templates */}
      {(filteredTemplates.length > 0 || filter === 'custom') && (
        <section aria-labelledby="templates-heading" className="space-y-3">
          <h2 id="templates-heading" className="font-display flex items-center gap-2 text-base font-bold">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Eigene Vorlagen
          </h2>

          {filteredTemplates.length === 0 ? (
            <div className="sb-surface p-7 text-center">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Du hast noch keine eigene Spielvorlage erstellt.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingTpl(undefined);
                  setTplModalOpen(true);
                }}
                className="sb-btn-primary mt-3.5 px-4 py-2.5 text-xs font-bold"
              >
                Erste Vorlage anlegen
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="sb-surface flex items-center justify-between gap-2 p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectGame(`custom:${tpl.id}`, tpl)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <GameIcon gameId={`custom:${tpl.id}`} customColor={tpl.color} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{tpl.name}</div>
                      <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                        {tpl.mode === 'categories'
                          ? `Kategorien-Block (${tpl.categories?.length ?? 0})`
                          : `Rundentabelle, ${tpl.winCondition === 'highest' ? 'höchste' : 'niedrigste'} gewinnt`}
                      </div>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTpl(tpl);
                        setTplModalOpen(true);
                      }}
                      aria-label={`Vorlage ${tpl.name} bearbeiten`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Edit2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTemplate(tpl.id)}
                      aria-label={`Vorlage ${tpl.name} löschen`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-rose-500 transition-colors hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Prebuilt Games Grid */}
      {filteredGames.length > 0 && (
        <section aria-labelledby="games-heading" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="games-heading" className="font-display text-base font-bold">
              Vorgefertigte Spielblöcke
            </h2>
            <span className="font-score text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              {filteredGames.length} Spiele
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game.id)}
                className="sb-surface group flex items-start gap-3.5 p-4 text-left transition-transform active:scale-[0.985]"
              >
                <GameIcon gameId={game.id} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-base font-bold tracking-tight">{game.name}</h3>
                    <span
                      className="shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-surface-muted)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {game.badge}
                    </span>
                  </div>
                  <p
                    className="mt-1 line-clamp-2 text-xs leading-relaxed"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {game.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <TemplateEditorModal
        key={editingTpl?.id ?? 'new'}
        open={tplModalOpen}
        initial={editingTpl}
        onClose={() => setTplModalOpen(false)}
      />

      <TableToolsModal open={toolsOpen} onClose={() => setToolsOpen(false)} />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
