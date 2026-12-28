import type {
  CaboPlayerEntry,
  DoppelkopfRoundMeta,
  Flip7PlayerEntry,
  GameConfig,
  KniffelFieldKey,
  KniffelPlayerSheet,
  Match,
  MatchPlayer,
  Phase10PlayerEntry,
  QwixxColor,
  QwixxPlayerSheet,
  SevenWondersPlayerSheet,
  SkatRoundMeta,
  SkyjoPlayerEntry,
  WizardPlayerEntry,
} from '../types/game';

/* ==================== FLIP 7 ==================== */

export function calcFlip7PlayerScore(entry: Flip7PlayerEntry, flip7Bonus = 15): number {
  if (entry.isBust) return 0;
  const base =
    entry.cards && entry.cards.length > 0
      ? entry.cards.reduce((sum, c) => sum + c, 0)
      : entry.basePoints;
  const multiplied = entry.hasX2 ? base * 2 : base;
  const plusSum = entry.plusModifiers.reduce((sum, m) => sum + m, 0);
  const bonus = entry.hasFlip7 ? flip7Bonus : 0;
  return multiplied + plusSum + bonus;
}

/* ==================== CABO ==================== */

export function calcCaboRoundScores(
  players: MatchPlayer[],
  entries: Record<string, CaboPlayerEntry>,
  prevTotals: Record<string, number>,
  prevResetCounts: Record<string, number>,
  config: GameConfig,
): { scores: Record<string, number>; updatedEntries: Record<string, CaboPlayerEntry> } {
  const scores: Record<string, number> = {};
  const updatedEntries: Record<string, CaboPlayerEntry> = {};

  const kamikazePlayer = players.find((p) => entries[p.id]?.kamikaze);
  const caller = players.find((p) => entries[p.id]?.calledCabo);
  const minRaw = Math.min(...players.map((p) => entries[p.id]?.rawPoints ?? 0));
  const failedPenalty = config.caboFailedPenalty ?? 10;

  for (const p of players) {
    const rawEntry = entries[p.id] ?? { rawPoints: 0 };
    const entryCopy: CaboPlayerEntry = { ...rawEntry, resetApplied: false, failedCallPenalty: 0 };

    let delta: number;
    if (kamikazePlayer) {
      delta = p.id === kamikazePlayer.id ? 0 : 50;
    } else if (caller && p.id === caller.id) {
      if (rawEntry.rawPoints <= minRaw) {
        // Cabo call succeeded -> 0 points
        delta = 0;
      } else {
        // Cabo call failed -> own points + penalty
        entryCopy.failedCallPenalty = failedPenalty;
        delta = rawEntry.rawPoints + failedPenalty;
      }
    } else {
      delta = rawEntry.rawPoints;
    }

    // Check 100 -> 50 Reset rule
    const prev = prevTotals[p.id] ?? 0;
    const resets = prevResetCounts[p.id] ?? 0;
    const canReset = config.caboReset100 !== false && (!config.caboResetOnce || resets === 0);
    if (canReset && prev + delta === 100) {
      delta -= 50;
      entryCopy.resetApplied = true;
    }

    scores[p.id] = delta;
    updatedEntries[p.id] = entryCopy;
  }

  return { scores, updatedEntries };
}

/* ==================== WIZARD ==================== */

export function calcWizardPlayerScore(entry: WizardPlayerEntry): number {
  if (entry.bid === entry.tricks) {
    return 20 + entry.tricks * 10;
  }
  return -10 * Math.abs(entry.bid - entry.tricks);
}

export function getWizardMaxRounds(playerCount: number): number {
  if (playerCount <= 0) return 15;
  return Math.floor(60 / playerCount);
}

/* ==================== KNIFFEL ==================== */

export const KNIFFEL_UPPER_KEYS: KniffelFieldKey[] = [
  'ones',
  'twos',
  'threes',
  'fours',
  'fives',
  'sixes',
];

export const KNIFFEL_LOWER_KEYS: KniffelFieldKey[] = [
  'threeOfAKind',
  'fourOfAKind',
  'fullHouse',
  'smallStraight',
  'largeStraight',
  'kniffel',
  'chance',
];

export interface KniffelSummary {
  upperSum: number;
  upperBonus: number;
  upperTotal: number;
  upperParDelta: number; // + / - compared to 3-of-each par for filled upper fields
  lowerSum: number;
  extraKniffelPoints: number;
  grandTotal: number;
  filledCount: number;
  isComplete: boolean;
}

export function calcKniffelSummary(
  sheet: KniffelPlayerSheet | undefined,
  kniffelBonusValue = 100,
): KniffelSummary {
  const fields = sheet?.fields ?? {};
  let upperSum = 0;
  let upperPar = 0;
  let filledCount = 0;

  KNIFFEL_UPPER_KEYS.forEach((key, idx) => {
    const val = fields[key];
    if (typeof val === 'number') {
      upperSum += val;
      upperPar += (idx + 1) * 3;
      filledCount++;
    }
  });

  let lowerSum = 0;
  for (const key of KNIFFEL_LOWER_KEYS) {
    const val = fields[key];
    if (typeof val === 'number') {
      lowerSum += val;
      filledCount++;
    }
  }

  const upperBonus = upperSum >= 63 ? 35 : 0;
  const upperTotal = upperSum + upperBonus;
  const extraKniffelPoints = (sheet?.extraKniffels ?? 0) * kniffelBonusValue;
  const grandTotal = upperTotal + lowerSum + extraKniffelPoints;

  return {
    upperSum,
    upperBonus,
    upperTotal,
    upperParDelta: upperSum - upperPar,
    lowerSum,
    extraKniffelPoints,
    grandTotal,
    filledCount,
    isComplete: filledCount >= 13,
  };
}

/* ==================== SKYJO ==================== */

export function shouldSkyjoDoubleOpener(
  players: MatchPlayer[],
  entries: Record<string, SkyjoPlayerEntry>,
): boolean {
  const opener = players.find((p) => entries[p.id]?.isOpener);
  if (!opener) return false;
  const openerPoints = entries[opener.id]?.rawPoints ?? 0;
  if (openerPoints <= 0) return false;
  return players.some(
    (p) => p.id !== opener.id && (entries[p.id]?.rawPoints ?? 0) <= openerPoints,
  );
}

export function calcSkyjoRoundScores(
  players: MatchPlayer[],
  entries: Record<string, SkyjoPlayerEntry>,
): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const p of players) {
    const e = entries[p.id] ?? { rawPoints: 0 };
    scores[p.id] = e.doubled && e.rawPoints > 0 ? e.rawPoints * 2 : e.rawPoints;
  }
  return scores;
}

/* ==================== PHASE 10 ==================== */

export function calcPhase10State(match: Match): Record<string, { phase: number; completedPhases: number; penaltyPoints: number }> {
  const totalPhases = match.config.phase10TotalPhases ?? 10;
  const state: Record<string, { phase: number; completedPhases: number; penaltyPoints: number }> = {};
  for (const p of match.players) {
    state[p.id] = { phase: 1, completedPhases: 0, penaltyPoints: 0 };
  }
  for (const round of match.rounds) {
    for (const p of match.players) {
      state[p.id].penaltyPoints += round.scores[p.id] ?? 0;
      const entry: Phase10PlayerEntry | undefined = round.meta?.phase10?.[p.id];
      if (entry?.phaseCompleted) {
        state[p.id].completedPhases += 1;
        state[p.id].phase = Math.min(totalPhases + 1, state[p.id].completedPhases + 1);
      }
    }
  }
  return state;
}

/* ==================== DOPPELKOPF ==================== */

export function calcDoppelkopfRoundScores(
  players: MatchPlayer[],
  meta: DoppelkopfRoundMeta,
  scoringMode: 'zero_sum' | 'winners_only' = 'zero_sum',
): Record<string, number> {
  const scores: Record<string, number> = {};
  const effective = meta.basePoints * Math.max(1, meta.bockMultiplier || 1);

  for (const p of players) {
    if (meta.sitterId && p.id === meta.sitterId) {
      scores[p.id] = 0;
      continue;
    }

    if (meta.gameType === 'solo' && meta.soloPlayerId) {
      const isSoloPlayer = p.id === meta.soloPlayerId;
      const soloWon = meta.winnerTeam === 're';
      if (isSoloPlayer) {
        scores[p.id] = soloWon ? effective * 3 : scoringMode === 'zero_sum' ? -effective * 3 : 0;
      } else {
        scores[p.id] = !soloWon ? effective : scoringMode === 'zero_sum' ? -effective : 0;
      }
    } else {
      const isRe = meta.rePlayerIds.includes(p.id);
      const isWinner = (meta.winnerTeam === 're' && isRe) || (meta.winnerTeam === 'kontra' && !isRe);
      if (isWinner) {
        scores[p.id] = effective;
      } else {
        scores[p.id] = scoringMode === 'zero_sum' ? -effective : 0;
      }
    }
  }
  return scores;
}

/* ==================== SKAT ==================== */

export const SKAT_BASE_VALUES: Record<string, number> = {
  karo: 9,
  herz: 10,
  pik: 11,
  kreuz: 12,
  grand: 24,
};

export function calcSkatGameValue(meta: SkatRoundMeta): number {
  if (meta.mode !== 'normal') return 0;
  if (meta.gameType === 'direct') {
    return meta.directPoints ?? 0;
  }
  if (meta.gameType === 'null') {
    let val = 23;
    if (meta.hand && meta.ouvert) val = 59;
    else if (meta.ouvert) val = 46;
    else if (meta.hand) val = 35;
    return meta.won === false ? -2 * val : val;
  }
  const base = SKAT_BASE_VALUES[meta.gameType ?? 'karo'] ?? 9;
  const spitzen = Math.max(1, meta.spitzen ?? 1);
  let factor = spitzen + 1; // +1 for Spiel
  if (meta.hand) factor += 1;
  if (meta.schneider) factor += 1;
  if (meta.schneiderAngesagt) factor += 1;
  if (meta.schwarz) factor += 1;
  if (meta.schwarzAngesagt) factor += 1;
  if (meta.ouvert) factor += 1;

  const value = base * factor;
  return meta.won === false ? -2 * value : value;
}

export function calcSkatRoundScores(
  players: MatchPlayer[],
  meta: SkatRoundMeta,
): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const p of players) scores[p.id] = 0;

  if (meta.mode === 'eingepasst') {
    return scores;
  }

  if (meta.mode === 'ramsch') {
    if (meta.ramschPoints) {
      for (const p of players) {
        if (p.id === meta.sitterId) continue;
        const pts = meta.ramschPoints[p.id] ?? 0;
        scores[p.id] = pts > 0 ? -pts : pts;
      }
    }
    return scores;
  }

  if (meta.declarerId) {
    scores[meta.declarerId] = calcSkatGameValue(meta);
  }
  return scores;
}

/* ==================== SKIP-BO ==================== */

export function calcSkipBoRoundScores(
  players: MatchPlayer[],
  winnerId: string,
  remainingCards: Record<string, number>,
  winBonus = 25,
  cardPoints = 5,
): Record<string, number> {
  const scores: Record<string, number> = {};
  let oppCardSum = 0;
  for (const p of players) {
    if (p.id !== winnerId) {
      oppCardSum += Math.max(0, remainingCards[p.id] ?? 0);
    }
    scores[p.id] = 0;
  }
  scores[winnerId] = winBonus + oppCardSum * cardPoints;
  return scores;
}

/* ==================== 31 / BLITZ (SCHWIMMEN) ==================== */

export interface Blitz31PlayerStatus {
  lives: number; // startLives - losses; 0 = Schwimmt (if enabled), <0 = Raus
  status: 'alive' | 'swimming' | 'out';
  label: string;
}

export function calcBlitz31State(match: Match): Record<string, Blitz31PlayerStatus> {
  const startLives = match.config.blitzStartLives ?? 3;
  const hasSchwimmen = match.config.blitzHasSchwimmen !== false;
  const result: Record<string, Blitz31PlayerStatus> = {};

  for (const p of match.players) {
    const delta = match.rounds.reduce((sum, r) => sum + (r.scores[p.id] ?? 0), 0);
    const lives = startLives + delta;
    if (lives > 0) {
      result[p.id] = { lives, status: 'alive', label: `${lives} ${lives === 1 ? 'Leben' : 'Leben'}` };
    } else if (hasSchwimmen && lives === 0) {
      result[p.id] = { lives: 0, status: 'swimming', label: 'Schwimmt' };
    } else {
      result[p.id] = { lives, status: 'out', label: 'Raus' };
    }
  }
  return result;
}

/* ==================== QWIXX ==================== */

export const QWIXX_COLORS: QwixxColor[] = ['red', 'yellow', 'green', 'blue'];

export function calcQwixxRowPoints(crossCount: number): number {
  const n = Math.max(0, crossCount);
  return (n * (n + 1)) / 2;
}

export interface QwixxSummary {
  rowCounts: Record<QwixxColor, number>;
  rowPoints: Record<QwixxColor, number>;
  missPenalty: number;
  total: number;
}

export function calcQwixxSummary(sheet: QwixxPlayerSheet | undefined): QwixxSummary {
  const rowCounts: Record<QwixxColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  const rowPoints: Record<QwixxColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  let sum = 0;

  for (const color of QWIXX_COLORS) {
    const crosses = sheet?.rows?.[color]?.length ?? 0;
    const locked = Boolean(sheet?.locks?.[color]);
    const totalCrosses = crosses + (locked ? 1 : 0);
    rowCounts[color] = totalCrosses;
    const pts = calcQwixxRowPoints(totalCrosses);
    rowPoints[color] = pts;
    sum += pts;
  }

  const missPenalty = (sheet?.misses ?? 0) * 5;
  return {
    rowCounts,
    rowPoints,
    missPenalty,
    total: sum - missPenalty,
  };
}

/* ==================== 7 WONDERS ==================== */

export function calcSevenWondersScience(tablet: number, compass: number, gear: number): number {
  const a = Math.max(0, tablet);
  const b = Math.max(0, compass);
  const c = Math.max(0, gear);
  const sets = Math.min(a, b, c);
  return a * a + b * b + c * c + sets * 7;
}

export function calcSevenWondersTotal(sheet: SevenWondersPlayerSheet | undefined): {
  science: number;
  total: number;
} {
  if (!sheet) return { science: 0, total: 0 };
  const science = calcSevenWondersScience(
    sheet.scienceTablet,
    sheet.scienceCompass,
    sheet.scienceGear,
  );
  const total =
    (sheet.military || 0) +
    (sheet.treasury || 0) +
    (sheet.wonders || 0) +
    (sheet.civilian || 0) +
    (sheet.commercial || 0) +
    (sheet.guilds || 0) +
    science;
  return { science, total };
}

/* ==================== GENERIC TOTALS, RANKING & PROGRESSION ==================== */

export interface PlayerStanding {
  player: MatchPlayer;
  total: number;
  rank: number;
  secondaryLabel?: string;
  isEliminated?: boolean;
  isTargetReached?: boolean;
}

export function getPlayerTotals(match: Match): Record<string, number> {
  const totals: Record<string, number> = {};

  if (match.gameId === 'kniffel') {
    const bonusVal = match.config.kniffelBonusValue ?? 100;
    for (const p of match.players) {
      totals[p.id] = calcKniffelSummary(match.kniffelState?.[p.id], bonusVal).grandTotal;
    }
    return totals;
  }

  if (match.gameId === 'qwixx') {
    for (const p of match.players) {
      totals[p.id] = calcQwixxSummary(match.qwixxState?.[p.id]).total;
    }
    return totals;
  }

  if (match.gameId === 'sevenwonders') {
    for (const p of match.players) {
      totals[p.id] = calcSevenWondersTotal(match.sevenWondersState?.[p.id]).total;
    }
    return totals;
  }

  if (match.customTemplate?.mode === 'categories') {
    const cats = match.customTemplate.categories ?? [];
    for (const p of match.players) {
      let sum = 0;
      for (const cat of cats) {
        const raw = match.categoryScores?.[cat.id]?.[p.id];
        if (typeof raw === 'number') {
          const mult = cat.multiplier ?? 1;
          sum += (cat.negative ? -Math.abs(raw) : raw) * mult;
        }
      }
      totals[p.id] = Math.round(sum * 100) / 100;
    }
    return totals;
  }

  if (match.gameId === 'blitz31') {
    const startLives = match.config.blitzStartLives ?? 3;
    for (const p of match.players) {
      totals[p.id] = startLives + match.rounds.reduce((s, r) => s + (r.scores[p.id] ?? 0), 0);
    }
    return totals;
  }

  for (const p of match.players) {
    totals[p.id] = Math.round(
      match.rounds.reduce((sum, r) => sum + (r.scores[p.id] ?? 0), 0) * 100,
    ) / 100;
  }
  return totals;
}

export function getStandings(match: Match): PlayerStanding[] {
  const totals = getPlayerTotals(match);

  if (match.gameId === 'phase10') {
    const p10 = calcPhase10State(match);
    const totalPhases = match.config.phase10TotalPhases ?? 10;
    const sorted = [...match.players].sort((a, b) => {
      const sa = p10[a.id];
      const sb = p10[b.id];
      if (sb.completedPhases !== sa.completedPhases) {
        return sb.completedPhases - sa.completedPhases;
      }
      return sa.penaltyPoints - sb.penaltyPoints;
    });
    return sorted.map((player, idx) => {
      const s = p10[player.id];
      const finished = s.completedPhases >= totalPhases;
      return {
        player,
        total: s.penaltyPoints,
        rank: idx + 1,
        secondaryLabel: finished ? `Fertig (${totalPhases}/${totalPhases})` : `Phase ${s.phase}`,
        isTargetReached: finished,
      };
    });
  }

  if (match.gameId === 'blitz31') {
    const blitz = calcBlitz31State(match);
    const sorted = [...match.players].sort((a, b) => blitz[b.id].lives - blitz[a.id].lives);
    let currentRank = 1;
    return sorted.map((player, idx) => {
      if (idx > 0 && blitz[player.id].lives < blitz[sorted[idx - 1].id].lives) {
        currentRank = idx + 1;
      }
      const st = blitz[player.id];
      return {
        player,
        total: st.lives,
        rank: currentRank,
        secondaryLabel: st.label,
        isEliminated: st.status === 'out',
      };
    });
  }

  const winCond = match.config.winCondition ?? 'highest';
  const target = match.config.targetScore;
  const sorted = [...match.players].sort((a, b) => {
    const ta = totals[a.id] ?? 0;
    const tb = totals[b.id] ?? 0;
    return winCond === 'highest' ? tb - ta : ta - tb;
  });

  let currentRank = 1;
  return sorted.map((player, idx) => {
    const total = totals[player.id] ?? 0;
    if (idx > 0) {
      const prevTotal = totals[sorted[idx - 1].id] ?? 0;
      if (total !== prevTotal) currentRank = idx + 1;
    }
    const isTargetReached =
      typeof target === 'number' && target > 0
        ? total >= target
        : false;
    return {
      player,
      total,
      rank: currentRank,
      isTargetReached,
    };
  });
}

export interface ProgressionSeries {
  player: MatchPlayer;
  points: number[]; // index 0 = start (0 or startLives), index r = cumulative after round r
}

export function getProgressionSeries(match: Match): ProgressionSeries[] {
  const startVal = match.gameId === 'blitz31' ? (match.config.blitzStartLives ?? 3) : 0;
  return match.players.map((player) => {
    const points = [startVal];
    let running = startVal;
    for (const round of match.rounds) {
      running = Math.round((running + (round.scores[player.id] ?? 0)) * 100) / 100;
      points.push(running);
    }
    return { player, points };
  });
}

export function getCurrentDealer(match: Match): MatchPlayer | undefined {
  if (!match.players.length) return undefined;
  const idx = (match.dealerIndex + match.rounds.length) % match.players.length;
  return match.players[idx];
}

export function isMatchTargetTriggered(match: Match): { triggered: boolean; reason?: string } {
  if (match.gameId === 'wizard') {
    const maxR = getWizardMaxRounds(match.players.length);
    if (match.rounds.length >= maxR) {
      return { triggered: true, reason: `Alle ${maxR} Runden gespielt!` };
    }
    return { triggered: false };
  }

  if (match.gameId === 'kniffel') {
    const bonusVal = match.config.kniffelBonusValue ?? 100;
    const allComplete =
      match.players.length > 0 &&
      match.players.every((p) => calcKniffelSummary(match.kniffelState?.[p.id], bonusVal).isComplete);
    return allComplete ? { triggered: true, reason: 'Alle Kniffel-Felder ausgefüllt!' } : { triggered: false };
  }

  if (match.gameId === 'qwixx') {
    const fourMisses = match.players.find((p) => (match.qwixxState?.[p.id]?.misses ?? 0) >= 4);
    if (fourMisses) {
      return { triggered: true, reason: `${fourMisses.name} hat 4 Fehlwürfe erreicht!` };
    }
    const lockedColors = new Set<QwixxColor>();
    for (const p of match.players) {
      const locks = match.qwixxState?.[p.id]?.locks;
      if (locks) {
        for (const c of QWIXX_COLORS) {
          if (locks[c]) lockedColors.add(c);
        }
      }
    }
    if (lockedColors.size >= 2) {
      return { triggered: true, reason: `${lockedColors.size} Farbreihen abgeschlossen!` };
    }
    return { triggered: false };
  }

  if (match.gameId === 'phase10') {
    const totalPhases = match.config.phase10TotalPhases ?? 10;
    const p10 = calcPhase10State(match);
    const finisher = match.players.find((p) => p10[p.id].completedPhases >= totalPhases);
    return finisher
      ? { triggered: true, reason: `${finisher.name} hat alle ${totalPhases} Phasen geschafft!` }
      : { triggered: false };
  }

  if (match.gameId === 'blitz31') {
    const blitz = calcBlitz31State(match);
    const remaining = match.players.filter((p) => blitz[p.id].status !== 'out');
    if (match.players.length > 1 && remaining.length <= 1) {
      return {
        triggered: true,
        reason: remaining[0] ? `${remaining[0].name} hat als Letzte:r überlebt!` : 'Spiel beendet!',
      };
    }
    return { triggered: false };
  }

  const target = match.config.targetScore;
  if (typeof target === 'number' && target > 0 && match.rounds.length > 0) {
    const totals = getPlayerTotals(match);
    const hit = match.players.find((p) => (totals[p.id] ?? 0) >= target);
    if (hit) {
      return {
        triggered: true,
        reason: `Zielgrenze (${target} Pkt.) durch ${hit.name} erreicht!`,
      };
    }
  }

  const maxRounds = match.config.maxRounds;
  if (typeof maxRounds === 'number' && maxRounds > 0 && match.rounds.length >= maxRounds) {
    return { triggered: true, reason: `Rundenlimit (${maxRounds}) erreicht!` };
  }

  return { triggered: false };
}
