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
    <div className="space-y-6 px-4 py-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Spieler & Statistiken</h1>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Deine gespeicherte Spielgruppe mit Siegen und Siegquote aus allen abgeschlossenen Partien.
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
        className="flex gap-2"
      >
        <label htmlFor="new-player-name" className="sr-only">
          Neuen Spieler anlegen
        </label>
        <input
          id="new-player-name"
          name="playerName"
          type="text"
          autoComplete="off"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Neuen Spieler anlegen…"
          className="sb-input flex-1 px-4 py-3 text-sm"
        />
        <button
          type="submit"
          disabled={!newName.trim()}
          className="sb-btn-primary flex items-center gap-1.5 px-4 py-3 text-sm font-bold disabled:opacity-40"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" /> Speichern
        </button>
      </form>

      <section aria-labelledby="leaderboard-heading" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 id="leaderboard-heading" className="font-display flex items-center gap-2 text-base font-bold">
            <BarChart3 className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Ewige Rangliste
          </h2>
          <span className="font-score text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            {finishedMatches.length} Partien
          </span>
        </div>

        {stats.length === 0 ? (
          <div className="sb-surface p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Noch keine Spieler angelegt.
          </div>
        ) : (
          <div className="space-y-2.5">
            {stats.map((st, idx) => {
              const winRate = st.played > 0 ? Math.round((st.wins / st.played) * 100) : 0;
              const profile = players.find((p) => p.id === st.id);
              return (
                <div
                  key={st.id}
                  className="sb-surface flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="font-score w-6 text-center text-xs font-bold"
                      style={{ color: idx === 0 && st.wins > 0 ? 'var(--gold)' : 'var(--text-muted)' }}
                    >
                      #{idx + 1}
                    </span>
                    <PlayerAvatar name={st.name} color={st.color} size="md" />
                    <div className="min-w-0">
                      <div className="truncate font-bold">{st.name}</div>
                      <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span
                          className="font-score inline-flex items-center gap-1 font-bold"
                          style={{ color: 'var(--gold)' }}
                        >
                          <Trophy className="h-3 w-3" aria-hidden="true" /> {st.wins} Siege
                        </span>
                        <span className="font-score">{st.played} Partien</span>
                        {st.played > 0 && <span className="font-score">{winRate}%</span>}
                      </div>
                    </div>
                  </div>

                  {profile && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Spieler ${profile.name} bearbeiten`}
                        onClick={() => {
                          setEditing(profile);
                          setEditName(profile.name);
                          setEditColor(profile.color);
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Edit2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Spieler ${profile.name} löschen`}
                        onClick={() => deletePlayer(profile.id)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-500 transition-colors hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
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
              className="flex-1 rounded-xl border py-2.5 text-sm font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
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
              className="sb-btn-primary flex-1 py-2.5 text-sm font-bold disabled:opacity-40"
            >
              Speichern
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="edit-player-name" className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Name
            </label>
            <input
              id="edit-player-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="sb-input w-full px-3.5 py-2.5 text-sm font-bold"
            />
          </div>
          <div>
            <span className="mb-2 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Spielerfarbe
            </span>
            <div className="flex flex-wrap gap-2">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Farbe ${c} wählen`}
                  onClick={() => setEditColor(c)}
                  className={`h-8 w-8 rounded-full ${
                    editColor === c
                      ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-surface)]'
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
