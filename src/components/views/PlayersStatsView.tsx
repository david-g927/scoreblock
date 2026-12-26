import { BarChart3, Edit2, Trash2, Trophy, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PLAYER_COLORS } from '../../data/games';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { PlayerProfile } from '../../types/game';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';

export function PlayersStatsView() {
  const players = useStore((s) => s.players);
  const matches = useStore((s) => s.matches);
  const addPlayer = useStore((s) => s.addPlayer);
  const updatePlayer = useStore((s) => s.updatePlayer);
  const deletePlayer = useStore((s) => s.deletePlayer);

  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<PlayerProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PLAYER_COLORS[0]);

  const finishedMatches = useMemo(
    () => matches.filter((m) => m.status === 'finished'),
    [matches],
  );

  const stats = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; color: string; played: number; wins: number; games: Record<string, number> }
    >();

    for (const p of players) {
      map.set(p.id, { id: p.id, name: p.name, color: p.color, played: 0, wins: 0, games: {} });
    }

    for (const m of finishedMatches) {
      const standings = getStandings(m);
      for (const s of standings) {
        const entry =
          map.get(s.player.id) ?? {
            id: s.player.id,
            name: s.player.name,
            color: s.player.color,
            played: 0,
            wins: 0,
            games: {},
          };
        entry.played += 1;
        if (s.rank === 1) {
          entry.wins += 1;
          entry.games[m.title] = (entry.games[m.title] ?? 0) + 1;
        }
        map.set(s.player.id, entry);
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.played - a.played;
    });
  }, [players, finishedMatches]);

  const handleAdd = () => {
    if (!newName.trim()) return;
    addPlayer(newName.trim());
    setNewName('');
  };

  return (
    <div className="space-y-6 p-4">
      <header className="pt-1">
        <h1 className="text-2xl font-black">Spieler & Statistiken</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Verwalte deine Spielgruppe und sieh dir Siege & Quoten aus allen abgeschlossenen Partien an.
        </p>
      </header>

      {/* Add Player */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Neuen Spieler anlegen..."
          className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900"
        />
        <button
          type="submit"
          disabled={!newName.trim()}
          className="flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
        >
          <UserPlus className="h-4 w-4" /> Speichern
        </button>
      </form>

      {/* Leaderboard */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
          <BarChart3 className="h-3.5 w-3.5 text-indigo-500" /> Ewige Rangliste ({finishedMatches.length}{' '}
          abgeschlossene Partien)
        </h2>

        {stats.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
            Noch keine Spieler angelegt.
          </div>
        ) : (
          <div className="space-y-2">
            {stats.map((st, idx) => {
              const winRate = st.played > 0 ? Math.round((st.wins / st.played) * 100) : 0;
              const profile = players.find((p) => p.id === st.id);
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-5 text-center text-xs font-black text-slate-400">
                      #{idx + 1}
                    </span>
                    <PlayerAvatar name={st.name} color={st.color} size="md" />
                    <div className="min-w-0">
                      <div className="truncate font-extrabold">{st.name}</div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-400">
                          <Trophy className="h-3 w-3" /> {st.wins} Siege
                        </span>
                        <span>· {st.played} Partien</span>
                        {st.played > 0 && <span>· {winRate}%</span>}
                      </div>
                    </div>
                  </div>

                  {profile && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(profile);
                          setEditName(profile.name);
                          setEditColor(profile.color);
                        }}
                        className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlayer(profile.id)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Spieler bearbeiten"
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-slate-700"
            >
              Abbrechen
            </button>
            <button
              type="button"
              disabled={!editName.trim()}
              onClick={() => {
                if (!editing || !editName.trim()) return;
                updatePlayer(editing.id, { name: editName.trim(), color: editColor });
                setEditing(null);
              }}
              className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">Spielerfarbe</label>
            <div className="flex flex-wrap gap-2">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setEditColor(c)}
                  className={`h-8 w-8 rounded-full ${
                    editColor === c
                      ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900'
                      : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
