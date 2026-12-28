import { BarChart3, Edit2, Plus, Swords, Trash2, Trophy, UserPlus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getBuiltInGame, PLAYER_COLORS } from '../../data/games';
import { getStandings } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { PlayerGroup, PlayerProfile } from '../../types/game';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { useToast } from '../../store/useToast';

export function PlayersStatsView() {
  const players = useStore((s) => s.players);
  const playerGroups = useStore((s) => s.playerGroups);
  const matches = useStore((s) => s.matches);
  const addPlayer = useStore((s) => s.addPlayer);
  const updatePlayer = useStore((s) => s.updatePlayer);
  const deletePlayer = useStore((s) => s.deletePlayer);
  const savePlayerGroup = useStore((s) => s.savePlayerGroup);
  const deletePlayerGroup = useStore((s) => s.deletePlayerGroup);
  const showToast = useToast((s) => s.show);

  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<PlayerProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PLAYER_COLORS[0]);

  // Group editor modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PlayerGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);

  // Per-game filter & Head-to-Head
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [h2hA, setH2hA] = useState<string>('');
  const [h2hB, setH2hB] = useState<string>('');

  const finishedMatches = useMemo(
    () => matches.filter((m) => m.status === 'finished'),
    [matches],
  );

  const playedGames = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of finishedMatches) {
      if (!map.has(m.gameId)) {
        const label = m.customTemplate?.name ?? getBuiltInGame(m.gameId)?.name ?? m.title;
        map.set(m.gameId, label);
      }
    }
    return Array.from(map.entries());
  }, [finishedMatches]);

  const filteredMatches = useMemo(
    () =>
      gameFilter === 'all'
        ? finishedMatches
        : finishedMatches.filter((m) => m.gameId === gameFilter),
    [finishedMatches, gameFilter],
  );

  const stats = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        color: string;
        played: number;
        wins: number;
        totalScore: number;
        bestScore: number | null;
      }
    >();

    if (gameFilter === 'all') {
      for (const p of players) {
        map.set(p.id, {
          id: p.id,
          name: p.name,
          color: p.color,
          played: 0,
          wins: 0,
          totalScore: 0,
          bestScore: null,
        });
      }
    }

    for (const m of filteredMatches) {
      const standings = getStandings(m);
      const lowWins = m.config.winCondition === 'lowest';
      for (const s of standings) {
        const entry =
          map.get(s.player.id) ?? {
            id: s.player.id,
            name: s.player.name,
            color: s.player.color,
            played: 0,
            wins: 0,
            totalScore: 0,
            bestScore: null,
          };
        entry.played += 1;
        if (s.rank === 1) entry.wins += 1;
        entry.totalScore += s.total;
        if (entry.bestScore === null) {
          entry.bestScore = s.total;
        } else {
          entry.bestScore = lowWins
            ? Math.min(entry.bestScore, s.total)
            : Math.max(entry.bestScore, s.total);
        }
        map.set(s.player.id, entry);
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      const wrA = a.played > 0 ? a.wins / a.played : 0;
      const wrB = b.played > 0 ? b.wins / b.played : 0;
      if (wrB !== wrA) return wrB - wrA;
      return b.played - a.played;
    });
  }, [players, filteredMatches, gameFilter]);

  const effectiveH2hA = h2hA || players[0]?.id || '';
  const effectiveH2hB = h2hB || players[1]?.id || '';

  const headToHead = useMemo(() => {
    if (!effectiveH2hA || !effectiveH2hB || effectiveH2hA === effectiveH2hB) return null;
    let shared = 0;
    let aWins = 0;
    let bWins = 0;
    let ties = 0;

    for (const m of filteredMatches) {
      const hasA = m.players.some((p) => p.id === effectiveH2hA);
      const hasB = m.players.some((p) => p.id === effectiveH2hB);
      if (!hasA || !hasB) continue;
      shared += 1;
      const standings = getStandings(m);
      const rA = standings.find((s) => s.player.id === effectiveH2hA)?.rank ?? 99;
      const rB = standings.find((s) => s.player.id === effectiveH2hB)?.rank ?? 99;
      if (rA < rB) aWins += 1;
      else if (rB < rA) bWins += 1;
      else ties += 1;
    }

    return { shared, aWins, bWins, ties };
  }, [filteredMatches, effectiveH2hA, effectiveH2hB]);

  const handleAdd = () => {
    if (!newName.trim()) return;
    addPlayer(newName.trim());
    showToast(`Spieler „${newName.trim()}“ gespeichert`);
    setNewName('');
  };

  const openGroupEditor = (grp?: PlayerGroup) => {
    setEditingGroup(grp ?? null);
    setGroupName(grp?.name ?? '');
    setGroupMemberIds(grp?.playerIds ?? []);
    setGroupModalOpen(true);
  };

  const toggleGroupMember = (id: string) => {
    setGroupMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-6 px-4 py-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Spieler & Statistiken</h1>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Spielerprofile, Spielgruppen-Presets, Auswertungen nach Spiel und Direktvergleich.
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

      {/* Player Groups */}
      <section aria-labelledby="groups-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="groups-heading" className="font-display flex items-center gap-2 text-base font-bold">
            <Users className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Spielgruppen
          </h2>
          {players.length >= 2 && (
            <button
              type="button"
              onClick={() => openGroupEditor()}
              className="flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Gruppe anlegen
            </button>
          )}
        </div>

        {playerGroups.length === 0 ? (
          <div className="sb-surface p-5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Lege Spielgruppen (z.B. „Familie“ oder „Spieleabend“) an, um beim Starten einer Partie
            alle Spieler mit einem Tippen zu laden.
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {playerGroups.map((grp) => {
              const members = grp.playerIds
                .map((id) => players.find((p) => p.id === id))
                .filter((p): p is PlayerProfile => Boolean(p));
              return (
                <div
                  key={grp.id}
                  className="sb-surface flex items-center justify-between gap-2 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{grp.name}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {members.map((m) => (
                        <span
                          key={m.id}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: m.color }}
                          />
                          {m.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Gruppe ${grp.name} bearbeiten`}
                      onClick={() => openGroupEditor(grp)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Edit2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Gruppe ${grp.name} löschen`}
                      onClick={() => deletePlayerGroup(grp.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-rose-500 transition-colors hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Leaderboard with Per-Game Filter */}
      <section aria-labelledby="leaderboard-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="leaderboard-heading" className="font-display flex items-center gap-2 text-base font-bold">
            <BarChart3 className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Ewige Rangliste
          </h2>
          <span className="font-score text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            {filteredMatches.length} {filteredMatches.length === 1 ? 'Partie' : 'Partien'}
          </span>
        </div>

        {playedGames.length > 0 && (
          <div className="score-table-scroll flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setGameFilter('all')}
              className="shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors"
              style={{
                backgroundColor: gameFilter === 'all' ? 'var(--accent)' : 'var(--bg-surface)',
                borderColor: gameFilter === 'all' ? 'var(--accent)' : 'var(--border-subtle)',
                color: gameFilter === 'all' ? 'var(--accent-fg)' : 'var(--text-secondary)',
              }}
            >
              Alle Spiele
            </button>
            {playedGames.map(([gid, label]) => {
              const active = gameFilter === gid;
              return (
                <button
                  key={gid}
                  type="button"
                  onClick={() => setGameFilter(gid)}
                  className="shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors"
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
        )}

        {stats.length === 0 ? (
          <div className="sb-surface p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Noch keine Spieler angelegt.
          </div>
        ) : (
          <div className="space-y-2.5">
            {stats.map((st, idx) => {
              const winRate = st.played > 0 ? Math.round((st.wins / st.played) * 100) : 0;
              const avg = st.played > 0 ? Math.round((st.totalScore / st.played) * 10) / 10 : 0;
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
                        {gameFilter !== 'all' && st.played > 0 && (
                          <span className="font-score">
                            Ø {avg} · Best: {st.bestScore}
                          </span>
                        )}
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

      {/* Head-to-Head Comparison */}
      {players.length >= 2 && finishedMatches.length > 0 && (
        <section aria-labelledby="h2h-heading" className="sb-surface space-y-3.5 p-4">
          <h2 id="h2h-heading" className="font-display flex items-center gap-2 text-base font-bold">
            <Swords className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Direktvergleich (Head-to-Head)
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Ersten Spieler für Direktvergleich wählen"
              value={effectiveH2hA}
              onChange={(e) => setH2hA(e.target.value)}
              className="sb-input px-3 py-2 text-xs font-bold"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Zweiten Spieler für Direktvergleich wählen"
              value={effectiveH2hB}
              onChange={(e) => setH2hB(e.target.value)}
              className="sb-input px-3 py-2 text-xs font-bold"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {headToHead && headToHead.shared > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  {players.find((p) => p.id === effectiveH2hA)?.name}:{' '}
                  <span className="font-score">{headToHead.aWins}</span>
                </span>
                <span className="font-score" style={{ color: 'var(--text-muted)' }}>
                  {headToHead.ties > 0 ? `${headToHead.ties}× Gleichstand · ` : ''}
                  {headToHead.shared} Duelle
                </span>
                <span>
                  {players.find((p) => p.id === effectiveH2hB)?.name}:{' '}
                  <span className="font-score">{headToHead.bWins}</span>
                </span>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  style={{
                    width: `${(headToHead.aWins / headToHead.shared) * 100}%`,
                    backgroundColor: players.find((p) => p.id === effectiveH2hA)?.color ?? 'var(--accent)',
                  }}
                />
                <div
                  style={{
                    width: `${(headToHead.ties / headToHead.shared) * 100}%`,
                    backgroundColor: 'var(--border-strong)',
                  }}
                />
                <div
                  style={{
                    width: `${(headToHead.bWins / headToHead.shared) * 100}%`,
                    backgroundColor: players.find((p) => p.id === effectiveH2hB)?.color ?? 'var(--gold)',
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {effectiveH2hA === effectiveH2hB
                ? 'Wähle zwei unterschiedliche Spieler aus.'
                : 'Diese beiden Spieler haben in diesem Filter noch keine gemeinsame Partie abgeschlossen.'}
            </p>
          )}
        </section>
      )}

      {/* Edit Player Modal */}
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

      {/* Group Editor Modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroup ? 'Spielgruppe bearbeiten' : 'Neue Spielgruppe'}
        subtitle="Wähle die Mitglieder in gewünschter Sitzreihenfolge"
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="flex-1 rounded-xl border py-2.5 text-sm font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              Abbrechen
            </button>
            <button
              type="button"
              disabled={!groupName.trim() || groupMemberIds.length === 0}
              onClick={() => {
                savePlayerGroup({
                  id: editingGroup?.id,
                  name: groupName.trim(),
                  playerIds: groupMemberIds,
                });
                showToast(`Spielgruppe „${groupName.trim()}“ gespeichert!`);
                setGroupModalOpen(false);
              }}
              className="sb-btn-primary flex-1 py-2.5 text-sm font-bold disabled:opacity-40"
            >
              Gruppe speichern
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="group-name-input" className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Gruppenname
            </label>
            <input
              id="group-name-input"
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="z.B. Familie, WG-Abend, Doko-Runde…"
              className="sb-input w-full px-3.5 py-2.5 text-sm font-bold"
            />
          </div>
          <div>
            <span className="mb-2 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Mitglieder ({groupMemberIds.length} gewählt)
            </span>
            <div className="flex flex-wrap gap-2">
              {players.map((p) => {
                const selected = groupMemberIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGroupMember(p.id)}
                    className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                      borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                      color: selected ? 'var(--accent-soft-text)' : 'var(--text-secondary)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
