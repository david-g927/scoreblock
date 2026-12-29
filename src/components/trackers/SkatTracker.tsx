import { Calculator, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { calcSkatGameValue, calcSkatRoundScores, getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, MatchRound, SkatRoundMeta } from '../../types/game';
import { Modal } from '../common/Modal';
import { TouchNumberInput } from '../common/TouchNumberInput';

export function SkatTracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);

  const [mode, setMode] = useState<SkatRoundMeta['mode']>('normal');
  const [sitterId, setSitterId] = useState<string | undefined>(undefined);
  const [declarerId, setDeclarerId] = useState<string>(match.players[0]?.id ?? '');
  const [gameType, setGameType] = useState<NonNullable<SkatRoundMeta['gameType']>>('karo');
  const [spitzen, setSpitzen] = useState(1);
  const [hand, setHand] = useState(false);
  const [schneider, setSchneider] = useState(false);
  const [schneiderAngesagt, setSchneiderAngesagt] = useState(false);
  const [schwarz, setSchwarz] = useState(false);
  const [schwarzAngesagt, setSchwarzAngesagt] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [won, setWon] = useState(true);
  const [directPoints, setDirectPoints] = useState(24);
  const [ramschPoints, setRamschPoints] = useState<Record<string, number>>({});

  const totals = getPlayerTotals(match);

  const openNew = () => {
    setEditingRound(null);
    const nextSitter =
      match.players.length === 4
        ? match.players[(match.dealerIndex + match.rounds.length) % match.players.length]?.id
        : undefined;
    setSitterId(nextSitter);
    const active = match.players.filter((p) => p.id !== nextSitter);
    setDeclarerId(active[0]?.id ?? match.players[0]?.id ?? '');
    setMode('normal');
    setGameType('karo');
    setSpitzen(1);
    setHand(false);
    setSchneider(false);
    setSchneiderAngesagt(false);
    setSchwarz(false);
    setSchwarzAngesagt(false);
    setOuvert(false);
    setWon(true);
    setDirectPoints(24);
    setRamschPoints(Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setModalOpen(true);
  };

  const openEdit = (r: MatchRound) => {
    const sk = r.meta?.skat;
    if (!sk) return;
    setEditingRound(r);
    setMode(sk.mode);
    setSitterId(sk.sitterId);
    setDeclarerId(sk.declarerId ?? match.players[0]?.id ?? '');
    setGameType(sk.gameType ?? 'karo');
    setSpitzen(sk.spitzen ?? 1);
    setHand(Boolean(sk.hand));
    setSchneider(Boolean(sk.schneider));
    setSchneiderAngesagt(Boolean(sk.schneiderAngesagt));
    setSchwarz(Boolean(sk.schwarz));
    setSchwarzAngesagt(Boolean(sk.schwarzAngesagt));
    setOuvert(Boolean(sk.ouvert));
    setWon(sk.won !== false);
    setDirectPoints(sk.directPoints ?? 0);
    setRamschPoints(sk.ramschPoints ?? Object.fromEntries(match.players.map((p) => [p.id, 0])));
    setModalOpen(true);
  };

  const meta: SkatRoundMeta = useMemo(
    () => ({
      mode,
      sitterId,
      declarerId,
      gameType,
      spitzen,
      hand,
      schneider,
      schneiderAngesagt,
      schwarz,
      schwarzAngesagt,
      ouvert,
      won,
      directPoints,
      ramschPoints,
    }),
    [
      mode,
      sitterId,
      declarerId,
      gameType,
      spitzen,
      hand,
      schneider,
      schneiderAngesagt,
      schwarz,
      schwarzAngesagt,
      ouvert,
      won,
      directPoints,
      ramschPoints,
    ],
  );

  const calculatedValue = useMemo(() => calcSkatGameValue(meta), [meta]);
  const previewScores = useMemo(
    () => calcSkatRoundScores(match.players, meta),
    [match.players, meta],
  );

  const activePlayers = match.players.filter((p) => p.id !== sitterId);

  const handleSave = () => {
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores: previewScores,
        meta: { ...editingRound.meta, skat: meta },
      });
    } else {
      addRound(match.id, {
        scores: previewScores,
        meta: { skat: meta },
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="score-table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="sticky left-0 z-10 w-16 bg-slate-50 px-3 py-3 text-left text-xs font-bold text-slate-400 dark:bg-slate-950">
                  Spiel
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[84px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[88px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-cyan-600 dark:text-cyan-400">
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
                    Noch kein Skat-Spiel eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => {
                  const sk = r.meta?.skat;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => match.status === 'active' && openEdit(r)}
                      className={match.status === 'active' ? 'cursor-pointer hover:bg-cyan-50/40 dark:hover:bg-cyan-950/20' : ''}
                    >
                      <td className="sticky left-0 bg-white px-3 py-2.5 text-xs dark:bg-slate-900">
                        <div className="font-bold text-slate-500">#{r.roundNumber}</div>
                        <div className="text-[10px] uppercase text-slate-400">
                          {sk?.mode === 'ramsch'
                            ? 'Ramsch'
                            : sk?.mode === 'eingepasst'
                              ? 'Pass'
                              : sk?.gameType ?? ''}
                        </div>
                      </td>
                      {match.players.map((p) => {
                        const val = r.scores[p.id] ?? 0;
                        return (
                          <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                            {val === 0 ? (
                              <span className="text-slate-300 dark:text-slate-600">–</span>
                            ) : (
                              <span
                                className={`font-bold ${
                                  val > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-500'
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-600 py-3.5 text-base font-bold text-white shadow-lg shadow-cyan-600/20 transition hover:bg-cyan-700 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Skat-Spiel {match.rounds.length + 1} eintragen
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={`Skat – Spiel ${editingRound ? editingRound.roundNumber : match.rounds.length + 1}`}
        subtitle="Spielwert-Rechner, Direkteingabe oder Ramsch"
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
              onClick={handleSave}
              className="flex-1 rounded-xl bg-cyan-600 py-2.5 text-sm font-bold text-white"
            >
              Speichern{' '}
              {mode === 'normal'
                ? `(${calculatedValue >= 0 ? `+${calculatedValue}` : calculatedValue})`
                : ''}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* 4-Player Geber/Sitter */}
          {match.players.length === 4 && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Geber (setzt aus)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {match.players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSitterId(p.id);
                      if (declarerId === p.id) {
                        const other = match.players.find((x) => x.id !== p.id);
                        if (other) setDeclarerId(other.id);
                      }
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

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['normal', 'Normal'],
                ['ramsch', 'Ramsch'],
                ['eingepasst', 'Eingepasst'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-xl py-2 text-xs font-bold ${
                  mode === m
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'normal' && (
            <div className="space-y-4">
              {/* Declarer */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                  Alleinspieler
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {activePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setDeclarerId(p.id)}
                      className={`truncate rounded-xl border py-2.5 text-xs font-bold ${
                        declarerId === p.id
                          ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-200'
                          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Suit / Game Type */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                  Spielart
                </label>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {(
                    [
                      ['karo', '♦ Karo (9)'],
                      ['herz', '♥ Herz (10)'],
                      ['pik', '♠ Pik (11)'],
                      ['kreuz', '♣ Kreuz (12)'],
                      ['grand', 'Grand (24)'],
                      ['null', 'Null (23+)'],
                      ['direct', 'Direkteingabe'],
                    ] as const
                  ).map(([gt, label]) => (
                    <button
                      key={gt}
                      type="button"
                      onClick={() => setGameType(gt)}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        gameType === gt
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {gameType === 'direct' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    Punkte direkt (negativ bei Verlust)
                  </label>
                  <TouchNumberInput
                    label="Skat – Punkte direkt"
                    allowNegative
                    showZero
                    align="right"
                    value={directPoints}
                    onChange={(n) => setDirectPoints(n ?? 0)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-right text-xl font-extrabold tabular-nums dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              ) : (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                  {gameType !== 'null' && (
                    <div>
                      <span className="mb-1.5 block text-xs font-semibold text-slate-500">
                        Spitzen (Mit / Ohne)
                      </span>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setSpitzen(n)}
                            className={`h-9 flex-1 rounded-xl text-sm font-extrabold ${
                              spitzen === n
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Modifiers */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHand((v) => !v)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        hand ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      Hand
                    </button>
                    {gameType !== 'null' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSchneider((v) => !v)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            schneider ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-900'
                          }`}
                        >
                          Schneider
                        </button>
                        <button
                          type="button"
                          onClick={() => setSchneiderAngesagt((v) => !v)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            schneiderAngesagt ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-900'
                          }`}
                        >
                          Schn. ang.
                        </button>
                        <button
                          type="button"
                          onClick={() => setSchwarz((v) => !v)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            schwarz ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-900'
                          }`}
                        >
                          Schwarz
                        </button>
                        <button
                          type="button"
                          onClick={() => setSchwarzAngesagt((v) => !v)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            schwarzAngesagt ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-900'
                          }`}
                        >
                          Schw. ang.
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setOuvert((v) => !v)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        ouvert ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      Ouvert
                    </button>
                  </div>

                  {/* Won / Lost */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setWon(true)}
                      className={`rounded-xl py-2.5 text-xs font-extrabold ${
                        won
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Gewonnen
                    </button>
                    <button
                      type="button"
                      onClick={() => setWon(false)}
                      className={`rounded-xl py-2.5 text-xs font-extrabold ${
                        !won
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Verloren (× −2)
                    </button>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 dark:bg-slate-900">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Calculator className="h-4 w-4 text-cyan-500" /> Berechneter Spielwert
                    </span>
                    <span
                      className={`text-xl font-extrabold tabular-nums ${
                        calculatedValue >= 0 ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {calculatedValue >= 0 ? `+${calculatedValue}` : calculatedValue}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'ramsch' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-500">
                Trage die Minuspunkte (Augen) des/der Verlierer ein (werden automatisch abgezogen):
              </p>
              {activePlayers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                >
                  <span className="font-bold">{p.name}</span>
                  <TouchNumberInput
                    label={`${p.name} – Ramsch-Augen`}
                    min={0}
                    showZero
                    align="right"
                    value={ramschPoints[p.id] ?? 0}
                    onChange={(n) =>
                      setRamschPoints((prev) => ({
                        ...prev,
                        [p.id]: Math.max(0, n ?? 0),
                      }))
                    }
                    className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-right font-bold tabular-nums dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              ))}
            </div>
          )}

          {mode === 'eingepasst' && (
            <div className="rounded-2xl bg-slate-100 p-4 text-center text-sm text-slate-500 dark:bg-slate-800">
              Alle Spieler haben gepasst – Runde wird mit 0 Punkten protokolliert (Geber rückt weiter).
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
