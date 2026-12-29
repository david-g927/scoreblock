export type BuiltInGameId =
  | 'general'
  | 'flip7'
  | 'cabo'
  | 'wizard'
  | 'kniffel'
  | 'skyjo'
  | 'phase10'
  | 'uno'
  | 'romme'
  | 'doppelkopf'
  | 'skat'
  | 'skipbo'
  | 'blitz31'
  | 'qwixx'
  | 'sechsnimmt'
  | 'sevenwonders';

export type WinCondition = 'highest' | 'lowest';

export interface QuickButtonDef {
  id: string;
  label: string;
  op: 'add' | 'mul' | 'set';
  value: number;
}

export interface CategoryDef {
  id: string;
  name: string;
  multiplier?: number;
  negative?: boolean;
}

export interface CustomTemplate {
  id: string;
  name: string;
  description?: string;
  mode: 'rounds' | 'categories';
  winCondition: WinCondition;
  targetScore?: number;
  quickButtons: QuickButtonDef[];
  categories?: CategoryDef[];
  color: string;
  createdAt: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface PlayerGroup {
  id: string;
  name: string;
  playerIds: string[];
  createdAt: string;
}

export interface MatchPlayer {
  id: string;
  name: string;
  color: string;
}

export interface GameConfig {
  winCondition: WinCondition;
  targetScore?: number;
  maxRounds?: number;
  // General
  quickButtons?: QuickButtonDef[];
  showDealer?: boolean;
  // Flip 7
  flip7Bonus?: number; // default 15
  // Cabo
  caboReset100?: boolean; // 100 -> 50
  caboResetOnce?: boolean; // only once per player or unlimited
  caboFailedPenalty?: number; // default 10 (optional 0 or 5 or 10)
  // Wizard
  wizardForbidExactSum?: boolean; // Plus/Minus-Regel
  // Kniffel
  kniffelBonusValue?: number; // default 100 (or 50)
  // Skyjo
  skyjoDoublePenalty?: boolean; // auto-hint / x2 when opener not lowest
  // Phase 10
  phase10TotalPhases?: number; // default 10
  // UNO
  unoScoringMode?: 'winner_gains' | 'losers_get_points';
  // Rommé
  rommeHandDouble?: boolean;
  // Doppelkopf
  dokoScoringMode?: 'zero_sum' | 'winners_only';
  dokoTrackBock?: boolean;
  // Skat
  skatScoringMode?: 'standard' | 'seger_fabian';
  // Skip-Bo
  skipboWinBonus?: number; // default 25
  skipboCardPoints?: number; // default 5
  // 31 / Blitz (Schwimmen)
  blitzStartLives?: number; // default 3 (+ Schwimmen = 4. Chance)
  blitzHasSchwimmen?: boolean; // default true
}

export interface Flip7PlayerEntry {
  basePoints: number;
  cards?: number[]; // optional tapped cards 0-12
  plusModifiers: number[]; // +2, +4, +6, +8, +10
  hasX2: boolean;
  hasFlip7: boolean;
  isBust: boolean;
  isFrozen?: boolean;
}

export interface CaboPlayerEntry {
  rawPoints: number;
  calledCabo?: boolean;
  kamikaze?: boolean;
  resetApplied?: boolean;
  failedCallPenalty?: number;
}

export interface WizardPlayerEntry {
  bid: number;
  tricks: number;
}

export interface SkyjoPlayerEntry {
  rawPoints: number;
  isOpener?: boolean;
  doubled?: boolean;
}

export interface Phase10PlayerEntry {
  penaltyPoints: number;
  phaseCompleted: boolean;
}

export interface DoppelkopfRoundMeta {
  gameType: 'normal' | 'solo' | 'hochzeit' | 'armut';
  rePlayerIds: string[];
  soloPlayerId?: string;
  sitterId?: string;
  winnerTeam: 're' | 'kontra';
  basePoints: number;
  specials: string[];
  bockMultiplier: number; // 1, 2, 4...
  triggeredNewBock: boolean;
}

export interface SkatRoundMeta {
  mode: 'normal' | 'ramsch' | 'eingepasst';
  declarerId?: string;
  sitterId?: string;
  gameType?: 'karo' | 'herz' | 'pik' | 'kreuz' | 'grand' | 'null' | 'direct';
  spitzen?: number;
  hand?: boolean;
  schneider?: boolean;
  schneiderAngesagt?: boolean;
  schwarz?: boolean;
  schwarzAngesagt?: boolean;
  ouvert?: boolean;
  won?: boolean;
  directPoints?: number;
  ramschLoserIds?: string[];
  ramschPoints?: Record<string, number>;
}

export interface Blitz31RoundMeta {
  eventType: 'normal' | 'blitz31' | 'three_of_kind';
  winnerId?: string; // for blitz31 / 30.5
  loserIds: string[]; // players losing 1 life
}

export interface RoundMeta {
  note?: string;
  dealerId?: string;
  flip7?: Record<string, Flip7PlayerEntry>;
  cabo?: Record<string, CaboPlayerEntry>;
  wizard?: Record<string, WizardPlayerEntry>;
  skyjo?: Record<string, SkyjoPlayerEntry>;
  phase10?: Record<string, Phase10PlayerEntry>;
  unoWinnerId?: string;
  rommeWinnerId?: string;
  rommeDoubled?: boolean;
  doppelkopf?: DoppelkopfRoundMeta;
  skat?: SkatRoundMeta;
  skipboWinnerId?: string;
  skipboRemainingCards?: Record<string, number>;
  blitz31?: Blitz31RoundMeta;
}

export interface MatchRound {
  id: string;
  roundNumber: number;
  scores: Record<string, number>; // score delta per playerId (for blitz31: -1 or 0)
  meta?: RoundMeta;
  timestamp: string;
}

export type KniffelFieldKey =
  | 'ones'
  | 'twos'
  | 'threes'
  | 'fours'
  | 'fives'
  | 'sixes'
  | 'threeOfAKind'
  | 'fourOfAKind'
  | 'fullHouse'
  | 'smallStraight'
  | 'largeStraight'
  | 'kniffel'
  | 'chance';

export interface KniffelPlayerSheet {
  fields: Partial<Record<KniffelFieldKey, number | null>>;
  extraKniffels: number; // count of additional Kniffels
}

export type QwixxColor = 'red' | 'yellow' | 'green' | 'blue';

export interface QwixxPlayerSheet {
  rows: Record<QwixxColor, number[]>; // checked numbers per row
  locks: Record<QwixxColor, boolean>; // bonus lock cross per row
  misses: number; // 0..4 (-5 each)
}

export interface SevenWondersPlayerSheet {
  military: number;
  treasury: number;
  wonders: number;
  civilian: number;
  commercial: number;
  guilds: number;
  // Science symbols: auto-calculated as a^2 + b^2 + c^2 + min(a,b,c)*7
  scienceTablet: number;
  scienceCompass: number;
  scienceGear: number;
}

export interface Match {
  id: string;
  gameId: string; // BuiltInGameId or `custom:${templateId}`
  customTemplate?: CustomTemplate;
  title: string;
  players: MatchPlayer[];
  status: 'active' | 'finished';
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  dealerIndex: number;
  config: GameConfig;
  rounds: MatchRound[];
  kniffelState?: Record<string, KniffelPlayerSheet>;
  qwixxState?: Record<string, QwixxPlayerSheet>;
  sevenWondersState?: Record<string, SevenWondersPlayerSheet>;
  categoryScores?: Record<string, Record<string, number | null>>;
  bockRemaining?: number; // for Doppelkopf ongoing bock rounds counter
}

export type ThemeMode = 'system' | 'light' | 'dark';

export type DesignStyle = 'tabletop' | 'studio' | 'arcade';

export type KeypadMode = 'auto' | 'always' | 'system';

export interface AuthUser {
  id: string;
  username: string;
}

export interface UserSettings {
  theme: ThemeMode;
  designStyle: DesignStyle;
  wakeLockEnabled: boolean;
  keypadMode?: KeypadMode;
}

export interface AppBackupData {
  version: number;
  exportedAt: string;
  players: PlayerProfile[];
  playerGroups?: PlayerGroup[];
  matches: Match[];
  customTemplates: CustomTemplate[];
  settings?: Partial<UserSettings>;
}
