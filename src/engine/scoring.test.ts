import { describe, expect, it } from 'vitest';
import type { Match, MatchPlayer } from '../types/game';
import { evaluateScoreExpression } from './calculator';
import {
  calcBlitz31State,
  calcCaboRoundScores,
  calcDoppelkopfRoundScores,
  calcFlip7PlayerScore,
  calcKniffelSummary,
  calcQwixxSummary,
  calcSevenWondersScience,
  calcSevenWondersTotal,
  calcSkatGameValue,
  calcSkipBoRoundScores,
  calcSkyjoRoundScores,
  calcWizardPlayerScore,
  getStandings,
  shouldSkyjoDoubleOpener,
} from './scoring';
import { formatMatchSummaryText } from './summary';

const players: MatchPlayer[] = [
  { id: 'p1', name: 'Anna', color: '#4f46e5' },
  { id: 'p2', name: 'Ben', color: '#10b981' },
  { id: 'p3', name: 'Clara', color: '#f59e0b' },
  { id: 'p4', name: 'David', color: '#ef4444' },
];

describe('evaluateScoreExpression', () => {
  it('evaluates basic arithmetic expressions safely', () => {
    expect(evaluateScoreExpression('12+8')).toBe(20);
    expect(evaluateScoreExpression('10 + 5 * 2')).toBe(20);
    expect(evaluateScoreExpression('(10+5)×2')).toBe(30);
    expect(evaluateScoreExpression('-15+3')).toBe(-12);
    expect(evaluateScoreExpression('invalid')).toBeNull();
  });
});

describe('Flip 7 scoring', () => {
  it('doubles number cards before adding +modifiers and Flip 7 bonus', () => {
    expect(
      calcFlip7PlayerScore(
        {
          basePoints: 30,
          plusModifiers: [4, 6],
          hasX2: true,
          hasFlip7: true,
          isBust: false,
        },
        15,
      ),
    ).toBe(85); // 30*2 + 10 + 15
  });

  it('returns 0 on bust regardless of cards/modifiers', () => {
    expect(
      calcFlip7PlayerScore({
        basePoints: 40,
        plusModifiers: [10],
        hasX2: true,
        hasFlip7: true,
        isBust: true,
      }),
    ).toBe(0);
  });
});

describe('Cabo scoring', () => {
  it('awards 0 to successful Cabo caller and applies 100->50 reset', () => {
    const { scores, updatedEntries } = calcCaboRoundScores(
      players.slice(0, 2),
      {
        p1: { rawPoints: 5, calledCabo: true },
        p2: { rawPoints: 20 },
      },
      { p1: 40, p2: 80 },
      { p1: 0, p2: 0 },
      { winCondition: 'lowest', caboReset100: true, caboFailedPenalty: 10 },
    );
    expect(scores.p1).toBe(0);
    expect(scores.p2).toBe(-30); // 80 + 20 = 100 -> reset to 50 (-30 delta)
    expect(updatedEntries.p2.resetApplied).toBe(true);
  });

  it('applies Kamikaze (+50 for everyone else, 0 for caller)', () => {
    const { scores } = calcCaboRoundScores(
      players.slice(0, 3),
      {
        p1: { rawPoints: 50, kamikaze: true },
        p2: { rawPoints: 4 },
        p3: { rawPoints: 9 },
      },
      { p1: 0, p2: 0, p3: 0 },
      { p1: 0, p2: 0, p3: 0 },
      { winCondition: 'lowest', caboReset100: true },
    );
    expect(scores).toEqual({ p1: 0, p2: 50, p3: 50 });
  });
});

describe('Wizard scoring', () => {
  it('scores exact hits and misses correctly', () => {
    expect(calcWizardPlayerScore({ bid: 0, tricks: 0 })).toBe(20);
    expect(calcWizardPlayerScore({ bid: 3, tricks: 3 })).toBe(50);
    expect(calcWizardPlayerScore({ bid: 2, tricks: 4 })).toBe(-20);
  });
});

describe('Kniffel scoring', () => {
  it('calculates upper bonus at 63 and extra kniffels', () => {
    const summary = calcKniffelSummary(
      {
        fields: {
          ones: 3,
          twos: 6,
          threes: 9,
          fours: 12,
          fives: 15,
          sixes: 18, // sum = 63 -> +35 bonus
          fullHouse: 25,
          kniffel: 50,
        },
        extraKniffels: 1,
      },
      100,
    );
    expect(summary.upperSum).toBe(63);
    expect(summary.upperBonus).toBe(35);
    expect(summary.extraKniffelPoints).toBe(100);
    expect(summary.grandTotal).toBe(63 + 35 + 75 + 100);
  });
});

describe('Skyjo scoring', () => {
  it('detects when opener does not have strictly lowest score and doubles positive points', () => {
    const entries = {
      p1: { rawPoints: 12, isOpener: true, doubled: true },
      p2: { rawPoints: 10 },
    };
    expect(shouldSkyjoDoubleOpener(players.slice(0, 2), entries)).toBe(true);
    expect(calcSkyjoRoundScores(players.slice(0, 2), entries)).toEqual({ p1: 24, p2: 10 });
  });
});

describe('Doppelkopf scoring', () => {
  it('scores normal zero-sum game with bock multiplier and Solo 3x', () => {
    const normal = calcDoppelkopfRoundScores(
      players,
      {
        gameType: 'normal',
        rePlayerIds: ['p1', 'p2'],
        winnerTeam: 're',
        basePoints: 3,
        specials: [],
        bockMultiplier: 2,
        triggeredNewBock: false,
      },
      'zero_sum',
    );
    expect(normal).toEqual({ p1: 6, p2: 6, p3: -6, p4: -6 });

    const solo = calcDoppelkopfRoundScores(
      players,
      {
        gameType: 'solo',
        rePlayerIds: [],
        soloPlayerId: 'p1',
        winnerTeam: 're',
        basePoints: 2,
        specials: [],
        bockMultiplier: 1,
        triggeredNewBock: false,
      },
      'zero_sum',
    );
    expect(solo).toEqual({ p1: 6, p2: -2, p3: -2, p4: -2 });
  });
});

describe('Skat scoring', () => {
  it('calculates Grand, Suit, Null and lost multiplier (-2x)', () => {
    expect(
      calcSkatGameValue({ mode: 'normal', gameType: 'grand', spitzen: 2, won: true }),
    ).toBe(72); // (2+1)*24
    expect(
      calcSkatGameValue({ mode: 'normal', gameType: 'herz', spitzen: 1, hand: true, won: false }),
    ).toBe(-60); // -(2 * 10 * 3)
    expect(
      calcSkatGameValue({ mode: 'normal', gameType: 'null', hand: true, ouvert: true, won: true }),
    ).toBe(59);
  });
});

describe('Skip-Bo & 31/Blitz', () => {
  it('calculates Skip-Bo winner bonus + opponent cards', () => {
    expect(calcSkipBoRoundScores(players.slice(0, 3), 'p1', { p2: 4, p3: 6 }, 25, 5)).toEqual({
      p1: 75,
      p2: 0,
      p3: 0,
    });
  });

  it('tracks 31/Blitz lives, swimming and elimination', () => {
    const match: Match = {
      id: 'm1',
      gameId: 'blitz31',
      title: '31',
      players: players.slice(0, 2),
      status: 'active',
      createdAt: '',
      updatedAt: '',
      dealerIndex: 0,
      config: { winCondition: 'highest', blitzStartLives: 2, blitzHasSchwimmen: true },
      rounds: [
        { id: 'r1', roundNumber: 1, scores: { p1: -1, p2: 0 }, timestamp: '' },
        { id: 'r2', roundNumber: 2, scores: { p1: -1, p2: 0 }, timestamp: '' },
        { id: 'r3', roundNumber: 3, scores: { p1: -1, p2: 0 }, timestamp: '' },
      ],
    };
    const st = calcBlitz31State(match);
    expect(st.p1.status).toBe('out');
    expect(st.p2.status).toBe('alive');
    expect(getStandings(match)[0].player.id).toBe('p2');
  });
});

describe('Qwixx & 7 Wonders & Summary export', () => {
  it('calculates Qwixx triangle scores, lock bonus and misses', () => {
    const res = calcQwixxSummary({
      rows: {
        red: [2, 4, 6, 8, 10, 12], // 6 + 1 lock = 7 -> 28
        yellow: [3, 5], // 2 -> 3
        green: [],
        blue: [11], // 1 -> 1
      },
      locks: { red: true, yellow: false, green: false, blue: false },
      misses: 2, // -10
    });
    expect(res.rowPoints.red).toBe(28);
    expect(res.rowPoints.yellow).toBe(3);
    expect(res.missPenalty).toBe(10);
    expect(res.total).toBe(22); // 28 + 3 + 1 - 10
  });

  it('calculates 7 Wonders science formula and grand total', () => {
    expect(calcSevenWondersScience(2, 2, 1)).toBe(4 + 4 + 1 + 7); // 16
    const res = calcSevenWondersTotal({
      military: 6,
      treasury: 3,
      wonders: 10,
      civilian: 12,
      commercial: 4,
      guilds: 7,
      scienceTablet: 2,
      scienceCompass: 2,
      scienceGear: 1,
    });
    expect(res.science).toBe(16);
    expect(res.total).toBe(58);
  });

  it('formats a readable WhatsApp summary text', () => {
    const match: Match = {
      id: 'm_sum',
      gameId: 'wizard',
      title: 'Wizard Abend',
      players: players.slice(0, 2),
      status: 'finished',
      createdAt: '2026-12-28T00:00:00Z',
      updatedAt: '2026-12-28T00:00:00Z',
      finishedAt: '2026-12-28T00:00:00Z',
      dealerIndex: 0,
      config: { winCondition: 'highest' },
      rounds: [{ id: 'r1', roundNumber: 1, scores: { p1: 50, p2: 20 }, timestamp: '' }],
    };
    const txt = formatMatchSummaryText(match);
    expect(txt).toContain('Wizard Abend');
    expect(txt).toContain('1. Anna: 50 Pkt.');
    expect(txt).toContain('2. Ben: 20 Pkt.');
  });
});
