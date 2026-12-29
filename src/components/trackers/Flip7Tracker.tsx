import { ChevronDown, ChevronUp, Flame, Plus, Snowflake, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { calcFlip7PlayerScore, getPlayerTotals } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Flip7PlayerEntry, Match, MatchRound } from '../../types/game';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { TouchNumberInput } from '../common/TouchNumberInput';

const PLUS_MODS = [2, 4, 6, 8, 10];
const NUMBER_CARDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function emptyFlip7Entry(): Flip7PlayerEntry {
  return {
    basePoints: 0,
    cards: [],
    plusModifiers: [],
    hasX2: false,
    hasFlip7: false,
    isBust: false,
    isFrozen: false,
  };
}

export function Flip7Tracker({ match }: { match: Match }) {
  const addRound = useStore((s) => s.addRound);
  const updateRound = useStore((s) => s.updateRound);
  const deleteRound = useStore((s) => s.deleteRound);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<MatchRound | null>(null);
  const [entries, setEntries] = useState<Record<string, Flip7PlayerEntry>>({});
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const flip7Bonus = match.config.flip7Bonus ?? 15;
  const totals = getPlayerTotals(match);

  const openNew = () => {
    setEditingRound(null);
    setEntries(Object.fromEntries(match.players.map((p) => [p.id, emptyFlip7Entry()])));
    setExpandedCards({});
    setModalOpen(true);
  };

  const openEdit = (round: MatchRound) => {
    setEditingRound(round);
    setEntries(
      Object.fromEntries(
        match.players.map((p) => [
          p.id,
          round.meta?.flip7?.[p.id]
            ? {
                ...emptyFlip7Entry(),
                ...round.meta.flip7[p.id],
                plusModifiers: [...(round.meta.flip7[p.id].plusModifiers ?? [])],
                cards: [...(round.meta.flip7[p.id].cards ?? [])],
              }
            : { ...emptyFlip7Entry(), basePoints: round.scores[p.id] ?? 0 },
        ]),
      ),
    );
    setExpandedCards({});
    setModalOpen(true);
  };

  const updateEntry = (playerId: string, updater: (prev: Flip7PlayerEntry) => Flip7PlayerEntry) => {
    setEntries((prev) => ({
      ...prev,
      [playerId]: updater(prev[playerId] ?? emptyFlip7Entry()),
    }));
  };

  const toggleCard = (playerId: string, card: number) => {
    updateEntry(playerId, (e) => {
      const current = e.cards ?? [];
      const nextCards = current.includes(card)
        ? current.filter((c) => c !== card)
        : [...current, card].sort((a, b) => a - b);
      const sum = nextCards.reduce((s, c) => s + c, 0);
      return {
        ...e,
        isBust: false,
        cards: nextCards,
        basePoints: sum,
        hasFlip7: nextCards.length >= 7 ? true : e.hasFlip7 && nextCards.length === 0,
      };
    });
  };

  const togglePlusMod = (playerId: string, mod: number) => {
    updateEntry(playerId, (e) => {
      const has = e.plusModifiers.includes(mod);
      return {
        ...e,
        isBust: false,
        plusModifiers: has
          ? e.plusModifiers.filter((m) => m !== mod)
          : [...e.plusModifiers, mod],
      };
    });
  };

  const handleSave = () => {
    const scores: Record<string, number> = {};
    for (const p of match.players) {
      scores[p.id] = calcFlip7PlayerScore(entries[p.id] ?? emptyFlip7Entry(), flip7Bonus);
    }
    if (editingRound) {
      updateRound(match.id, editingRound.id, {
        scores,
        meta: { ...editingRound.meta, flip7: entries },
      });
    } else {
      addRound(match.id, {
        scores,
        meta: { flip7: entries },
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
                <th className="sticky left-0 z-10 w-12 bg-slate-50 px-3 py-3 text-left text-xs font-bold text-slate-400 dark:bg-slate-950">
                  R
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[90px] px-3 py-2.5 text-right">
                    <div className="flex flex-col items-end">
                      <span className="max-w-[90px] truncate text-xs font-bold">{p.name}</span>
                      <span className="text-xs font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                        {totals[p.id]} / {match.config.targetScore ?? 200}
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
                    Noch keine Flip-7-Runde eingetragen.
                  </td>
                </tr>
              ) : (
                match.rounds.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => match.status === 'active' && openEdit(r)}
                    className={match.status === 'active' ? 'cursor-pointer hover:bg-amber-50/40 dark:hover:bg-amber-950/20' : ''}
                  >
                    <td className="sticky left-0 bg-white px-3 py-3 text-xs font-bold text-slate-400 dark:bg-slate-900">
                      R{r.roundNumber}
                    </td>
                    {match.players.map((p) => {
                      const e = r.meta?.flip7?.[p.id];
                      const pts = r.scores[p.id] ?? 0;
                      return (
                        <td key={p.id} className="px-3 py-2.5 text-right tabular-nums">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {e?.isBust ? <span className="text-rose-500">BUST</span> : `+${pts}`}
                          </div>
                          {e && !e.isBust && (
                            <div className="mt-0.5 flex flex-wrap justify-end gap-1">
                              {e.hasX2 && (
                                <span className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                  ×2
                                </span>
                              )}
                              {e.plusModifiers.length > 0 && (
                                <span className="rounded bg-indigo-100 px-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                                  +{e.plusModifiers.reduce((a, b) => a + b, 0)}
                                </span>
                              )}
                              {e.hasFlip7 && (
                                <span className="rounded bg-emerald-100 px-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                  F7
                                </span>
                              )}
                              {e.isFrozen && (
                                <span className="rounded bg-sky-100 px-1 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                                  ❄
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {match.status === 'active' && (
        <button
          type="button"
          onClick={openNew}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-base font-bold text-white shadow-lg shadow-amber-500/25 transition hover:bg-amber-600 active:scale-[0.99]"
        >
          <Plus className="h-5 w-5" />
          Runde {match.rounds.length + 1} werten
        </button>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={editingRound ? `Flip 7 – Runde ${editingRound.roundNumber}` : `Flip 7 – Runde ${match.rounds.length + 1}`}
        subtitle="Zahlenkarten-Summe eingeben (oder Karten antippen) + Modifikatoren wählen"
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
              className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white"
            >
              Runde speichern
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {match.players.map((p) => {
            const e = entries[p.id] ?? emptyFlip7Entry();
            const preview = calcFlip7PlayerScore(e, flip7Bonus);
            const showCards = Boolean(expandedCards[p.id]);
            const cardsSum = (e.cards ?? []).reduce((s, c) => s + c, 0);

            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-3.5 transition ${
                  e.isBust
                    ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/20'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar name={p.name} color={p.color} size="sm" />
                    <span className="font-bold">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-white px-2.5 py-1 text-base font-extrabold tabular-nums text-amber-600 shadow-2xs dark:bg-slate-900 dark:text-amber-400">
                      {e.isBust ? '0 (Bust)' : `+${preview}`}
                    </span>
                  </div>
                </div>

                {/* Base numeric input + quick fine-adjust + Bust / Freeze */}
                <div className="mb-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={e.isBust}
                    aria-label="Zahlenkarten-Summe um 1 verringern"
                    onClick={() =>
                      updateEntry(p.id, (cur) => ({
                        ...cur,
                        cards: [],
                        basePoints: Math.max(0, (cur.cards?.length ? cardsSum : cur.basePoints) - 1),
                      }))
                    }
                    className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-bold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                  >
                    −1
                  </button>
                  <div className="relative flex-1">
                    <TouchNumberInput
                      label={`${p.name} – Zahlenkarten`}
                      value={e.cards && e.cards.length > 0 ? cardsSum : e.basePoints}
                      disabled={e.isBust}
                      min={0}
                      align="right"
                      placeholder="Zahlenkarten-Summe"
                      onChange={(val) =>
                        updateEntry(p.id, (cur) => ({
                          ...cur,
                          cards: [],
                          basePoints: Math.max(0, val ?? 0),
                          isBust: false,
                        }))
                      }
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-right text-base font-bold tabular-nums outline-none focus:border-amber-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={e.isBust}
                    aria-label="Zahlenkarten-Summe um 1 erhöhen"
                    onClick={() =>
                      updateEntry(p.id, (cur) => ({
                        ...cur,
                        cards: [],
                        basePoints: (cur.cards?.length ? cardsSum : cur.basePoints) + 1,
                      }))
                    }
                    className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-bold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEntry(p.id, (cur) => ({ ...cur, isBust: !cur.isBust }))
                    }
                    className={`flex h-11 items-center gap-1 rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                      e.isBust
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                    }`}
                  >
                    <Flame className="h-4 w-4" /> Bust
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEntry(p.id, (cur) => ({ ...cur, isFrozen: !cur.isFrozen }))
                    }
                    title="Freeze-Karte erhalten"
                    className={`flex h-11 items-center justify-center rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                      e.isFrozen
                        ? 'bg-sky-500 text-white'
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
                    }`}
                  >
                    <Snowflake className="h-4 w-4" />
                  </button>
                </div>

                {/* Action buttons: x2, Flip 7 (+15), +2..+10 */}
                {!e.isBust && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateEntry(p.id, (cur) => ({ ...cur, hasX2: !cur.hasX2 }))}
                        className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                          e.hasX2
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                      >
                        ×2
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateEntry(p.id, (cur) => ({ ...cur, hasFlip7: !cur.hasFlip7 }))
                        }
                        className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                          e.hasFlip7
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Flip 7 (+{flip7Bonus})
                      </button>
                      {PLUS_MODS.map((m) => {
                        const active = e.plusModifiers.includes(m);
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => togglePlusMod(p.id, m)}
                            className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                              active
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                            }`}
                          >
                            +{m}
                          </button>
                        );
                      })}
                    </div>

                    {/* Expandable card-tap calculator */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCards((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                      }
                      className="mt-2.5 flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
                    >
                      {showCards ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      Karten-Tap-Rechner (0–12){' '}
                      {e.cards && e.cards.length > 0 ? `· ${e.cards.length} Karten (${cardsSum})` : ''}
                    </button>

                    {showCards && (
                      <div className="mt-2 grid grid-cols-7 gap-1.5">
                        {NUMBER_CARDS.map((card) => {
                          const picked = (e.cards ?? []).includes(card);
                          return (
                            <button
                              key={card}
                              type="button"
                              onClick={() => toggleCard(p.id, card)}
                              className={`h-9 rounded-xl text-sm font-extrabold tabular-nums transition active:scale-95 ${
                                picked
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              }`}
                            >
                              {card}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
