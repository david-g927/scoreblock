import type { TapCardDef } from '../components/common/CardTapCalculator';

/** Official Skyjo deck values (-2 to 12) color-coded like real Skyjo cards */
export const SKYJO_CARDS: TapCardDef[] = [
  { id: 'sky_-2', label: '-2', value: -2, bg: '#3730a3', fg: '#ffffff' },
  { id: 'sky_-1', label: '-1', value: -1, bg: '#4f46e5', fg: '#ffffff' },
  { id: 'sky_0', label: '0', value: 0, bg: '#0ea5e9', fg: '#ffffff' },
  { id: 'sky_1', label: '1', value: 1, bg: '#16a34a', fg: '#ffffff' },
  { id: 'sky_2', label: '2', value: 2, bg: '#16a34a', fg: '#ffffff' },
  { id: 'sky_3', label: '3', value: 3, bg: '#16a34a', fg: '#ffffff' },
  { id: 'sky_4', label: '4', value: 4, bg: '#16a34a', fg: '#ffffff' },
  { id: 'sky_5', label: '5', value: 5, bg: '#eab308', fg: '#1c1917' },
  { id: 'sky_6', label: '6', value: 6, bg: '#eab308', fg: '#1c1917' },
  { id: 'sky_7', label: '7', value: 7, bg: '#eab308', fg: '#1c1917' },
  { id: 'sky_8', label: '8', value: 8, bg: '#eab308', fg: '#1c1917' },
  { id: 'sky_9', label: '9', value: 9, bg: '#dc2626', fg: '#ffffff' },
  { id: 'sky_10', label: '10', value: 10, bg: '#dc2626', fg: '#ffffff' },
  { id: 'sky_11', label: '11', value: 11, bg: '#dc2626', fg: '#ffffff' },
  { id: 'sky_12', label: '12', value: 12, bg: '#b91c1c', fg: '#ffffff' },
];

/** Official Cabo deck values (0 to 13) with subtle ability labels */
export const CABO_CARDS: TapCardDef[] = [
  { id: 'cab_0', label: '0', value: 0, bg: '#0f766e', fg: '#ffffff' },
  { id: 'cab_1', label: '1', value: 1 },
  { id: 'cab_2', label: '2', value: 2 },
  { id: 'cab_3', label: '3', value: 3 },
  { id: 'cab_4', label: '4', value: 4 },
  { id: 'cab_5', label: '5', value: 5 },
  { id: 'cab_6', label: '6', value: 6 },
  { id: 'cab_7', label: '7', sublabel: 'Peek', value: 7, bg: '#0369a1', fg: '#ffffff' },
  { id: 'cab_8', label: '8', sublabel: 'Peek', value: 8, bg: '#0369a1', fg: '#ffffff' },
  { id: 'cab_9', label: '9', sublabel: 'Spy', value: 9, bg: '#7c3aed', fg: '#ffffff' },
  { id: 'cab_10', label: '10', sublabel: 'Spy', value: 10, bg: '#7c3aed', fg: '#ffffff' },
  { id: 'cab_11', label: '11', sublabel: 'Swap', value: 11, bg: '#c2410c', fg: '#ffffff' },
  { id: 'cab_12', label: '12', sublabel: 'Swap', value: 12, bg: '#c2410c', fg: '#ffffff' },
  { id: 'cab_13', label: '13', sublabel: 'Cabo', value: 13, bg: '#b91c1c', fg: '#ffffff' },
];

/** Rommé hand card values (2-10, B/D/K = 10, Ass = 11, Joker = 20) */
export const ROMME_CARDS: TapCardDef[] = [
  { id: 'rom_2', label: '2', value: 2 },
  { id: 'rom_3', label: '3', value: 3 },
  { id: 'rom_4', label: '4', value: 4 },
  { id: 'rom_5', label: '5', value: 5 },
  { id: 'rom_6', label: '6', value: 6 },
  { id: 'rom_7', label: '7', value: 7 },
  { id: 'rom_8', label: '8', value: 8 },
  { id: 'rom_9', label: '9', value: 9 },
  { id: 'rom_10', label: '10', value: 10 },
  { id: 'rom_b', label: 'Bube', sublabel: '10', value: 10, bg: '#047857', fg: '#ffffff' },
  { id: 'rom_d', label: 'Dame', sublabel: '10', value: 10, bg: '#047857', fg: '#ffffff' },
  { id: 'rom_k', label: 'König', sublabel: '10', value: 10, bg: '#047857', fg: '#ffffff' },
  { id: 'rom_a', label: 'Ass', sublabel: '11', value: 11, bg: '#b45309', fg: '#ffffff' },
  { id: 'rom_j', label: 'Joker', sublabel: '20', value: 20, bg: '#7c3aed', fg: '#ffffff' },
];

/** UNO card values (0-9, Action = 20, Wild/+4 = 50) */
export const UNO_CARDS: TapCardDef[] = [
  { id: 'uno_0', label: '0', value: 0 },
  { id: 'uno_1', label: '1', value: 1 },
  { id: 'uno_2', label: '2', value: 2 },
  { id: 'uno_3', label: '3', value: 3 },
  { id: 'uno_4', label: '4', value: 4 },
  { id: 'uno_5', label: '5', value: 5 },
  { id: 'uno_6', label: '6', value: 6 },
  { id: 'uno_7', label: '7', value: 7 },
  { id: 'uno_8', label: '8', value: 8 },
  { id: 'uno_9', label: '9', value: 9 },
  { id: 'uno_p2', label: '+2', sublabel: '20', value: 20, bg: '#d97706', fg: '#ffffff' },
  { id: 'uno_skip', label: 'Aus.', sublabel: '20', value: 20, bg: '#d97706', fg: '#ffffff' },
  { id: 'uno_rev', label: 'Ret.', sublabel: '20', value: 20, bg: '#d97706', fg: '#ffffff' },
  { id: 'uno_wild', label: 'Wahl', sublabel: '50', value: 50, bg: '#dc2626', fg: '#ffffff' },
  { id: 'uno_p4', label: '+4', sublabel: '50', value: 50, bg: '#991b1b', fg: '#ffffff' },
];

/** Phase 10 penalty card values */
export const PHASE10_CARDS: TapCardDef[] = [
  { id: 'p10_low', label: '1–9', sublabel: '+5 Pkt.', value: 5, bg: '#2563eb', fg: '#ffffff' },
  { id: 'p10_high', label: '10–12', sublabel: '+10 Pkt.', value: 10, bg: '#059669', fg: '#ffffff' },
  { id: 'p10_skip', label: 'Aussetzen', sublabel: '+15 Pkt.', value: 15, bg: '#d97706', fg: '#ffffff' },
  { id: 'p10_wild', label: 'Joker', sublabel: '+25 Pkt.', value: 25, bg: '#7c3aed', fg: '#ffffff' },
];

/** 6 nimmt! Hornochsen card types */
export const SECHSNIMMT_CARDS: TapCardDef[] = [
  { id: 'sn_1', label: '1 🐂', sublabel: 'Standard', value: 1 },
  { id: 'sn_2', label: '2 🐂', sublabel: 'Endziffer 5', value: 2, bg: '#0284c7', fg: '#ffffff' },
  { id: 'sn_3', label: '3 🐂', sublabel: 'Zehner', value: 3, bg: '#d97706', fg: '#ffffff' },
  { id: 'sn_5', label: '5 🐂', sublabel: 'Schnapszahl', value: 5, bg: '#ea580c', fg: '#ffffff' },
  { id: 'sn_7', label: '7 🐂', sublabel: 'Karte 55', value: 7, bg: '#dc2626', fg: '#ffffff' },
];
