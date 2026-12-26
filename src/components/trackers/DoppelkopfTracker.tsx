import { Flame, Minus, Plus, Shield, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { calcDoppelkopfRoundScores, getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { DoppelkopfRoundMeta, Match, MatchRound } from '../../types/game';
import { Modal } from '../common/Modal';

const DOKO_SPECIALS = [
  'Gegen die Alten',
  'Doppelkopf',
  'Fuchs gefangen',
  'Karlchen',
  'Keine 90',
  'Keine 60',
  'Keine 30',
  'Schwarz',
];

export function DoppelkopfTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);
  const setBockRemaining = useStore((s) => s.setBockRemaining);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);

  const defaultSitterId =
    match.players.length === 5
      ? match.players[(match.dealerIndex + match.rounds.length) % match.players.length]?.id
      : undefined;

  const [gameType, setGameType] = useState<DoppelkopfRoundMeta['gameType']>('normal');
  const [sitterId, setSitterId] = useState<string | undefined>(defaultSitterId);
  const [rePlayerIds, setRePlayerIds] = useState<string[]>([]);
  const [soloPlayerId, setSoloPlayerId] = useState<string | undefined>(undefined);
  const [winnerTeam, setWinnerTeam] = useState<'re' | 'kontra'>('re');
  const [basePoints, setBasePoints] = useState(1);
  const [specials, setSpecials] = useState<string[]>([]);
  const [bockMultiplier, setBockMultiplier] = useState(1);
  const [triggeredNewBock, setTriggeredNewBock] = useState(false);

  const totals = getPlayerTotals(match);
  const bockCount = match.bockRemaining ?? 0;
  const scoringMode = match.config.dokoScoringMode ?? 'zero_sum';

  const activePlayers = match.players.filter((p) => p.id !== sitterId);

  const openNew = () => {
    setEditingRound(null);
    const nextSitter =
      match.players.length === 5
        ? match.players[(match.dealerIndex + match.rounds.length) % match.players.length]?.id
        : undefined;
    setSitterId(nextSitter);
    setGameType('normal');
    setRePlayerIds([]);
    setSoloPlayerId(undefined);
    setWinnerTeam('re');
    setBasePoints(1);
    setSpecials([]);
    setBockMultiplier(bockCount > 0 ? 2 : 1);
    setTriggeredNewBock(false);
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    const dk = r.meta?.doppelkopf;
    if (!dk) return;
    setEditingRound(r);
    setGameType(dk.gameType);
    setSitterId(dk.sitterId);
    setRePlayerIds(dk.rePlayerIds);
    setSoloPlayerId(dk.soloPlayerId);
    setWinnerTeam(dk.winnerTeam);
    setBasePoints(dk.basePoints);
    setSpecials(dk.specials);
    setBockMultiplier(dk.bockMultiplier);
    setTriggeredNewBock(dk.triggeredNewBock);
    setModalOpen(true);
  };

  const currentMeta: DoppelkopfRoundMeta = useMemo(
    () => ({
      gameType,
      rePlayerIds,
      soloPlayerId,
      sitterId,
      winnerTeam,
      basePoints,
      specials,
      bockMultiplier,
      triggeredNewBock,
    }),
    [
      gameType,
      rePlayerIds,
      soloPlayerId,
      sitterId,
      winnerTeam,
      basePoints,
      specials,
      bockMultiplier,
      triggeredNewBock,
    ],
  );

  const previewScores = useMemo(
    () => calcDoppelkopfRoundScores(match.players, currentMeta, scoringMode),
    [match.players, currentMeta, scoringMode],
  );

  const isValid =
    gameType === 'solo' ? Boolean(soloPlayerId) : rePlayerIds.length === 2;

  const toggleRe = (id: string) => {
    if (gameType === 'solo') {
      setSoloPlayerId(id);
      return;
    }
    setRePlayerIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const toggleSpecial = (name: string) => {
    setSpecials((prev) => {
      const exists = prev.includes(name);
      setBasePoints((bp) => Math.max(0, bp + (exists ? -1 : 1)));
      return exists ? prev.filter((s) => s !== name) : [...prev, name];
    });
  };

  const handleSave = () => {
    if (!isValid) return;
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores: previewScores,
        meta: { ...editingRound.meta, doppelkopf: currentMeta },
      });
    } else {
      addRound(match.id, {
        scores: previewScores,
        meta: { doppelkopf: currentMeta },
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Bockrunden Status Banner */}
      {match.config.dokoTrackBock !== false && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-2">
            <Flame className={`h-5 w-5 ${bockCount > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
            <div>
              <div className="text-sm font-bold text-amber-950 dark:text-amber-200">
                {bockCount > 0 ? `Bockrunde aktiv! (${bockCount} übrig)` : 'Keine Bockrunde aktiv'}
              </div>
              <div className="text-[11px] text-amber-800/80 dark:text-amber-300/70">
                Nächste Runde wird automatisch ×2 gewertet
              </div>
            </div>
          </div>
          {match.status === 'active' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBockRemaining(match.id, bockCount - 1)}
                disabled={bockCount === 0}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-700 shadow-2xs disabled:opacity-30 dark:bg-slate-900 dark:text-slate-200"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setBockRemaining(match.id, bockCount + match.players.length)}
                className="rounded-xl bg-amber-500 px-2.5 py-1.5 text-xs font-extrabold text-white active:scale-95"
              >
                +{match.players.length} Bock
              </button>
            </div>
          )}
        </div>
      )}

      {/* Score Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="sticky left-0 z-10 w-16 bg-slate-50 px-3 py-3 text-left text-xs font-bold text-slate-400 dark:bg-slate-950">
                  Spiel
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[82px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[84px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                        {totals[p.id]}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {match.rounds.length === 0 ? (
                <tr>
                  <td colSpan={match.players.length + 1} className="px-4 py-10 text-center text-sm text-slate-400">
                    Noch kein Doppelkopf-Spiel eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => {
                  const dk = r.meta?.doppelkopf;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => match.status === 'active' && openEdit(r)}
                      className={match.status === 'active' ? 'cursor-pointer hover:bg-amber-50/40 dark:hover:bg-amber-950/20' : ''}
                    >
                      <td className="sticky left-0 bg-white px-3 py-2.5 text-xs dark:bg-slate-900">
                        <div className="font-bold text-slate-500">#{r.roundNumber}</div>
                        {dk && (
                          <div className="flex gap-1">
                            {dk.gameType === 'solo' && (
                              <span className="rounded bg-violet-100 px-1 text-[9px] font-bold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                                Solo
                              </span>
                            )}
                            {dk.bockMultiplier > 1 && (
                              <span className="rounded bg-amber-100 px-1 text-[9px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                ×{dk.bockMultiplier}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      {match.players.map((p) => {
                        const val = r.scores[p.id] ?? 0;
                        const isSitter = dk?.sitterId === p.id;
                        return (
                          <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                            {isSitter ? (
                              <span className="text-xs text-slate-300 dark:text-slate-600">—</span>
                            ) : (
                              <span
                                className={`font-bold ${
                                  val > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : val < 0
                                      ? 'text-rose-500'
                                      : 'text-slate-400'
                                }`}
                              >
                                {val > 0 ? `+${val}` : val}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {match.status === 'active' && (
        <button
          type="button"
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-3.5 text-base font-bold text-white shadow-lg shadow-amber-600/20 transition hover:bg-amber-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Spiel {match.rounds.length + 1} abrechnen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={`Doppelkopf – Spiel ${editingRound ? editingRound.roundNumber : match.rounds.length + 1}`}
        subtitle="Partei, Spielwert & Sonderpunkte wählen"
        footer={
          <div className="flex gap-2">
            {editingRound && (
              <button
                type="button"
                onClick={() => {
                  deleteRound(match.id, editingRound.id);
                  setModalOpen(false);
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-slate-700"
            >
              Abbrechen
            </button>
            <button
              type="button"
              disabled={!isValid}
              onClick={handleSave}
              className="flex-1 rounded-xl bg-amber-600 py-2.5 text-sm font-bold text-white disabled:opacity-40"
            >
              Abrechnen
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* 5-Player Sitter selector */}
          {match.players.length === 5 && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Aussetzer / Geber
              </label>
              <div className="flex flex-wrap gap-1.5">
                {match.players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSitterId(p.id);
                      setRePlayerIds((prev) => prev.filter((id) => id !== p.id));
                      if (soloPlayerId === p.id) setSoloPlayerId(undefined);
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      sitterId === p.id
                        ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Game Type */}
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                ['normal', 'Normal'],
                ['solo', 'Solo'],
                ['hochzeit', 'Hochzeit'],
                ['armut', 'Armut'],
              ] as const
            ).map(([gt, label]) => (
              <button
                key={gt}
                type="button"
                onClick={() => setGameType(gt)}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  gameType === gt
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Select Re / Solo Players */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              {gameType === 'solo'
                ? 'Wer spielt das Solo? (1 Spieler)'
                : `Wer war Re? (2 Spieler wählen: ${rePlayerIds.length}/2)`}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {activePlayers.map((p) => {
                const selected =
                  gameType === 'solo' ? soloPlayerId === p.id : rePlayerIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleRe(p.id)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm font-bold transition active:scale-95 ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase dark:bg-slate-800">
                      {selected ? (gameType === 'solo' ? 'SOLO' : 'RE') : 'KONTRA'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Winner Team */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setWinnerTeam('re')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-extrabold transition ${
                winnerTeam === 're'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Shield className="h-4 w-4" /> {gameType === 'solo' ? 'Solo gewinnt' : 'Re gewinnt'}
            </button>
            <button
              type="button"
              onClick={() => setWinnerTeam('kontra')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-extrabold transition ${
                winnerTeam === 'kontra'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Shield className="h-4 w-4" /> Kontra gewinnt
            </button>
          </div>

          {/* Points & Specials */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Spielwert (Punkte)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBasePoints((v) => Math.max(0, v - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 font-bold dark:bg-slate-800"
                >
                  −
                </button>
                <span className="min-w-8 text-center text-xl font-extrabold tabular-nums">
                  {basePoints}
                </span>
                <button
                  type="button"
                  onClick={() => setBasePoints((v) => v + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 font-bold dark:bg-slate-800"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DOKO_SPECIALS.map((sp) => {
                const active = specials.includes(sp);
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => toggleSpecial(sp)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    +1 {sp}
                  </button>
                );
              })}
            </div>

            {/* Bock multiplier + trigger */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500">Bock-Faktor:</span>
                {[1, 2, 4].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBockMultiplier(m)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      bockMultiplier === m
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    ×{m}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <input
                  type="checkbox"
                  checked={triggeredNewBock}
                  onChange={(e) => setTriggeredNewBock(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                Neue Bockrunde ausgelöst
              </label>
            </div>
          </div>

          {/* Live Preview */}
          {isValid && (
            <div className="flex flex-wrap justify-between gap-2 rounded-2xl bg-slate-100 p-3 text-xs dark:bg-slate-800/80">
              {match.players.map((p) => (
                <div key={p.id} className="text-center">
                  <div className="text-slate-500">{p.name}</div>
                  <div
                    className={`font-extrabold tabular-nums ${
                      previewScores[p.id] > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : previewScores[p.id] < 0
                          ? 'text-rose-500'
                          : 'text-slate-400'
                    }`}
                  >
                    {previewScores[p.id] > 0 ? `+${previewScores[p.id]}` : previewScores[p.id]}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
