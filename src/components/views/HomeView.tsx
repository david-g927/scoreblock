import {
  Edit2,
  Eye,
  Play,
  Plus,
  Search,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { BUILT_IN_GAMES } from '../../data/games';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { CustomTemplate } from '../../types/game';
import { TemplateEditorModal } from '../setup/TemplateEditorModal';

interface HomeViewProps {
  onSelectGame: (gameId: string, customTemplate?: CustomTemplate) => void;
  onOpenMatch: (matchId: string) => void;
  onOpenLiveCode: (code: string) => void;
}

export function HomeView({ onSelectGame, onOpenMatch, onOpenLiveCode }: HomeViewProps) {
  const matches = useStore((s) => s.matches);
  const customTemplates = useStore((s) => s.customTemplates);
  const deleteTemplate = useStore((s) => s.deleteTemplate);

  const [query, setQuery] = useState('');
  const [liveCodeInput, setLiveCodeInput] = useState('');
  const [filter, setFilter] = useState<'all' | 'karten' | 'stich' | 'wuerfel' | 'custom'>('all');
  const [tplModalOpen, setTplModalOpen] = useState(false);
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

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            ScoreBlock
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Dein digitaler Punktezettel am Spieltisch
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTpl(undefined);
            setTplModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95"
        >
          <Plus className="h-4 w-4" /> Eigene Vorlage
        </button>
      </header>

      {/* Active Matches Quick Resume */}
      {activeMatches.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Weiterspielen ({activeMatches.length})
          </h2>
          <div className="score-table-scroll flex gap-2.5 overflow-x-auto pb-1">
            {activeMatches.slice(0, 5).map((m) => {
              const leader = getStandings(m)[0];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m.id)}
                  className="flex min-w-[215px] flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-left transition hover:border-indigo-400 active:scale-[0.98] dark:border-indigo-900/60 dark:bg-indigo-950/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-extrabold text-indigo-950 dark:text-indigo-100">
                      {m.title}
                    </span>
                    <Play className="h-4 w-4 shrink-0 fill-indigo-600 text-indigo-600 dark:fill-indigo-400 dark:text-indigo-400" />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-indigo-800/80 dark:text-indigo-300/80">
                    <span>
                      {m.players.length} Spieler · R{m.rounds.length}
                    </span>
                    {leader && (
                      <span className="truncate font-bold">
                        1. {leader.player.name} ({leader.total})
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Universal General Table Hero Card */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => onSelectGame(generalGame.id)}
          className="group relative flex w-full items-center justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-5 text-left text-white shadow-lg shadow-indigo-600/20 transition active:scale-[0.99]"
        >
          <div className="relative z-10 max-w-[78%] space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs">
              <Table2 className="h-3 w-3" /> Für jedes Spiel
            </span>
            <h2 className="text-lg font-black">{generalGame.name}</h2>
            <p className="text-xs text-indigo-100">{generalGame.subtitle}</p>
          </div>
          <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs transition group-hover:scale-105">
            <Plus className="h-6 w-6" />
          </div>
        </button>

        {/* Join Live Share Code */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cleaned = liveCodeInput.replace(/\s+/g, '').toUpperCase();
            if (cleaned.length >= 6) {
              onOpenLiveCode(cleaned.slice(0, 6));
              setLiveCodeInput('');
            }
          }}
          className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <Eye className="h-4 w-4" />
          </div>
          <input
            type="text"
            maxLength={7}
            value={liveCodeInput}
            onChange={(e) => setLiveCodeInput(e.target.value.toUpperCase())}
            placeholder="Live-Code eingeben (z.B. K7M9P2)..."
            className="min-w-0 flex-1 bg-transparent font-mono text-sm font-bold tracking-wider uppercase outline-none placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={liveCodeInput.replace(/\s+/g, '').length < 6}
            className="shrink-0 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-35"
          >
            Live ansehen
          </button>
        </form>
      </section>

      {/* Search & Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Spiel suchen (z.B. Flip 7, Cabo, Wizard, Doko)..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        <div className="score-table-scroll flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['all', 'Alle'],
              ['karten', 'Kartenspiele'],
              ['stich', 'Stichspiele'],
              ['wuerfel', 'Würfel'],
              ['custom', `Eigene (${customTemplates.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filter === id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-white text-slate-600 border border-slate-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Templates */}
      {(filteredTemplates.length > 0 || filter === 'custom') && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> Eigene Vorlagen
            </h2>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <p className="text-sm text-slate-500">Noch keine eigene Vorlage angelegt.</p>
              <button
                type="button"
                onClick={() => {
                  setEditingTpl(undefined);
                  setTplModalOpen(true);
                }}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
              >
                Erste Vorlage erstellen
              </button>
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => onSelectGame(`custom:${tpl.id}`, tpl)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black text-white"
                      style={{ backgroundColor: tpl.color }}
                    >
                      {tpl.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold">{tpl.name}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {tpl.mode === 'categories'
                          ? `Kategorien-Block (${tpl.categories?.length ?? 0})`
                          : `Rundentabelle · ${tpl.winCondition === 'highest' ? 'Hoch' : 'Niedrig'} gewinnt`}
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
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      title="Bearbeiten"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTemplate(tpl.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      title="Löschen"
                    >
                      <Trash2 className="h-4 w-4" />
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
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Vorgefertigte Spiele ({filteredGames.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game.id)}
                className="group flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition hover:border-indigo-300 hover:shadow-md active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-black text-white shadow-sm ${game.accent}`}
                >
                  {game.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                      {game.name}
                    </h3>
                    <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {game.badge}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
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
    </div>
  );
}
