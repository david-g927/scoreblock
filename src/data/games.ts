import type { BuiltInGameId, GameConfig, QuickButtonDef } from '../types/game';

export interface GameDefinition {
  id: BuiltInGameId;
  name: string;
  subtitle: string;
  category: 'karten' | 'wuerfel' | 'stich' | 'allgemein';
  minPlayers: number;
  maxPlayers: number;
  defaultPlayers: number;
  accent: string; // Tailwind gradient/bg key
  badge: string;
  defaultConfig: GameConfig;
}

export const DEFAULT_QUICK_BUTTONS: QuickButtonDef[] = [
  { id: 'm5', label: '-5', op: 'add', value: -5 },
  { id: 'm1', label: '-1', op: 'add', value: -1 },
  { id: 'p1', label: '+1', op: 'add', value: 1 },
  { id: 'p5', label: '+5', op: 'add', value: 5 },
  { id: 'p10', label: '+10', op: 'add', value: 10 },
  { id: 'x2', label: '×2', op: 'mul', value: 2 },
  { id: 'zero', label: '0', op: 'set', value: 0 },
];

export const PLAYER_COLORS = [
  '#4f46e5', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Rose/Red
  '#06b6d4', // Cyan
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#f97316', // Orange
  '#14b8a6', // Teal
  '#84cc16', // Lime
];

export const BUILT_IN_GAMES: GameDefinition[] = [
  {
    id: 'general',
    name: 'Freie Rundentabelle',
    subtitle: 'Klassischer Block: Spieler × Runden mit Schnell-Buttons & Rechner',
    category: 'allgemein',
    minPlayers: 1,
    maxPlayers: 12,
    defaultPlayers: 4,
    accent: 'from-slate-600 to-slate-800',
    badge: 'Universal',
    defaultConfig: {
      winCondition: 'highest',
      showDealer: true,
      quickButtons: DEFAULT_QUICK_BUTTONS,
    },
  },
  {
    id: 'flip7',
    name: 'Flip 7',
    subtitle: 'Zahlen 0–12, +2..+10, ×2, Freeze, Bust & +15 Flip-7-Bonus',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 12,
    defaultPlayers: 4,
    accent: 'from-amber-500 to-orange-600',
    badge: 'Ziel 200',
    defaultConfig: {
      winCondition: 'highest',
      targetScore: 200,
      flip7Bonus: 15,
      showDealer: true,
    },
  },
  {
    id: 'cabo',
    name: 'Cabo',
    subtitle: 'Wenigste Punkte, Cabo-Ansage, Kamikaze & 100→50 Reset',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 6,
    defaultPlayers: 4,
    accent: 'from-teal-500 to-emerald-600',
    badge: 'Niedrigste',
    defaultConfig: {
      winCondition: 'lowest',
      targetScore: 100,
      caboReset100: true,
      caboResetOnce: false,
      caboFailedPenalty: 10,
      showDealer: true,
    },
  },
  {
    id: 'wizard',
    name: 'Wizard',
    subtitle: 'Ansagen & Stiche mit Live-Check und Auto-Wertung',
    category: 'stich',
    minPlayers: 3,
    maxPlayers: 6,
    defaultPlayers: 4,
    accent: 'from-indigo-500 to-violet-600',
    badge: 'Stichspiel',
    defaultConfig: {
      winCondition: 'highest',
      wizardForbidExactSum: true,
      showDealer: true,
    },
  },
  {
    id: 'kniffel',
    name: 'Kniffel / Yahtzee',
    subtitle: 'Kompletter Würfelblock mit 63er-Bonus & Kniffel-Bonus',
    category: 'wuerfel',
    minPlayers: 1,
    maxPlayers: 8,
    defaultPlayers: 3,
    accent: 'from-rose-500 to-red-600',
    badge: 'Würfelblock',
    defaultConfig: {
      winCondition: 'highest',
      kniffelBonusValue: 100,
    },
  },
  {
    id: 'skyjo',
    name: 'Skyjo',
    subtitle: 'Rundenpunkte inkl. Minuswerte & ×2-Aufdecker-Regel',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 8,
    defaultPlayers: 4,
    accent: 'from-sky-500 to-blue-600',
    badge: 'Ziel 100',
    defaultConfig: {
      winCondition: 'lowest',
      targetScore: 100,
      skyjoDoublePenalty: true,
      showDealer: true,
    },
  },
  {
    id: 'phase10',
    name: 'Phase 10',
    subtitle: 'Phasen 1–10 Fortschritt + Strafpunkte-Schnellrechner',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 6,
    defaultPlayers: 4,
    accent: 'from-purple-500 to-fuchsia-600',
    badge: '10 Phasen',
    defaultConfig: {
      winCondition: 'lowest',
      phase10TotalPhases: 10,
      showDealer: true,
    },
  },
  {
    id: 'uno',
    name: 'UNO',
    subtitle: 'Handkarten-Wertung mit Karten-Rechner (0–9, +20, +50)',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 10,
    defaultPlayers: 4,
    accent: 'from-red-500 to-amber-500',
    badge: 'Ziel 500',
    defaultConfig: {
      winCondition: 'highest',
      targetScore: 500,
      unoScoringMode: 'winner_gains',
      showDealer: true,
    },
  },
  {
    id: 'romme',
    name: 'Rommé',
    subtitle: 'Schnell-Buttons für Bild, Joker & Hand-Rommé (×2)',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 6,
    defaultPlayers: 4,
    accent: 'from-emerald-600 to-green-700',
    badge: 'Klassiker',
    defaultConfig: {
      winCondition: 'lowest',
      rommeHandDouble: true,
      showDealer: true,
    },
  },
  {
    id: 'doppelkopf',
    name: 'Doppelkopf',
    subtitle: '4/5 Spieler, Re/Kontra, Solo, Sonderpunkte & Bockrunden',
    category: 'stich',
    minPlayers: 4,
    maxPlayers: 5,
    defaultPlayers: 4,
    accent: 'from-amber-600 to-yellow-700',
    badge: '4–5 Spieler',
    defaultConfig: {
      winCondition: 'highest',
      dokoScoringMode: 'zero_sum',
      dokoTrackBock: true,
      showDealer: true,
    },
  },
  {
    id: 'skat',
    name: 'Skat',
    subtitle: '3/4 Spieler, Spielwert-Rechner (Farbe/Grand/Null) & Ramsch',
    category: 'stich',
    minPlayers: 3,
    maxPlayers: 4,
    defaultPlayers: 3,
    accent: 'from-cyan-600 to-blue-700',
    badge: '3–4 Spieler',
    defaultConfig: {
      winCondition: 'highest',
      skatScoringMode: 'standard',
      showDealer: true,
    },
  },
  {
    id: 'skipbo',
    name: 'Skip-Bo',
    subtitle: '+25 Rundensieg + 5 pro gegnerischer Stock-Karte',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 6,
    defaultPlayers: 4,
    accent: 'from-blue-500 to-indigo-600',
    badge: 'Ziel 500',
    defaultConfig: {
      winCondition: 'highest',
      targetScore: 500,
      skipboWinBonus: 25,
      skipboCardPoints: 5,
      showDealer: true,
    },
  },
  {
    id: 'blitz31',
    name: '31 / Blitz (Schwimmen)',
    subtitle: '3 Leben + Schwimmen, 1-Tap Verlierer & 31/Feuer-Button',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 9,
    defaultPlayers: 4,
    accent: 'from-pink-500 to-rose-600',
    badge: '3 Leben',
    defaultConfig: {
      winCondition: 'highest',
      blitzStartLives: 3,
      blitzHasSchwimmen: true,
      showDealer: true,
    },
  },
  {
    id: 'qwixx',
    name: 'Qwixx',
    subtitle: 'Digitaler 4-Farben-Ankreuzblock mit Dreieckszahlen & Fehlwürfen',
    category: 'wuerfel',
    minPlayers: 1,
    maxPlayers: 6,
    defaultPlayers: 4,
    accent: 'from-rose-600 to-amber-500',
    badge: 'Ankreuzblock',
    defaultConfig: {
      winCondition: 'highest',
    },
  },
  {
    id: 'sechsnimmt',
    name: '6 nimmt!',
    subtitle: 'Hornochsen zählen (+1/+2/+3/+5/+7), Ziel 66 – niedrigste gewinnt',
    category: 'karten',
    minPlayers: 2,
    maxPlayers: 10,
    defaultPlayers: 4,
    accent: 'from-orange-500 to-red-600',
    badge: 'Ziel 66',
    defaultConfig: {
      winCondition: 'lowest',
      targetScore: 66,
      showDealer: true,
    },
  },
  {
    id: 'sevenwonders',
    name: '7 Wonders',
    subtitle: 'Endwertungs-Block mit automatischem Wissenschafts-Rechner',
    category: 'allgemein',
    minPlayers: 2,
    maxPlayers: 7,
    defaultPlayers: 4,
    accent: 'from-amber-600 to-stone-700',
    badge: 'Endwertung',
    defaultConfig: {
      winCondition: 'highest',
    },
  },
];

export function getBuiltInGame(id: string): GameDefinition | undefined {
  return BUILT_IN_GAMES.find((g) => g.id === id);
}
