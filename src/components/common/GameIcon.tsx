import {
  ArrowUpRight,
  CheckSquare,
  Club,
  Compass,
  Crown,
  Dices,
  Flame,
  Grid3x3,
  Heart,
  Landmark,
  Layers,
  ListOrdered,
  Repeat2,
  Spade,
  Sparkles,
  Table2,
  Wand2,
} from 'lucide-react';
import type { BuiltInGameId } from '../../types/game';

interface GameVisualMeta {
  icon: typeof Dices;
  bg: string;
  fg: string;
}

const GAME_VISUALS: Record<BuiltInGameId, GameVisualMeta> = {
  general: { icon: Table2, bg: '#166534', fg: '#ffffff' },
  flip7: { icon: Flame, bg: '#d97706', fg: '#ffffff' },
  cabo: { icon: Compass, bg: '#0f766e', fg: '#ffffff' },
  wizard: { icon: Wand2, bg: '#4f46e5', fg: '#ffffff' },
  kniffel: { icon: Dices, bg: '#dc2626', fg: '#ffffff' },
  skyjo: { icon: Grid3x3, bg: '#0284c7', fg: '#ffffff' },
  phase10: { icon: ListOrdered, bg: '#7c3aed', fg: '#ffffff' },
  uno: { icon: Repeat2, bg: '#e11d48', fg: '#ffffff' },
  romme: { icon: Spade, bg: '#047857', fg: '#ffffff' },
  doppelkopf: { icon: Crown, bg: '#b45309', fg: '#ffffff' },
  skat: { icon: Club, bg: '#0e7490', fg: '#ffffff' },
  skipbo: { icon: ArrowUpRight, bg: '#2563eb', fg: '#ffffff' },
  blitz31: { icon: Heart, bg: '#be185d', fg: '#ffffff' },
  qwixx: { icon: CheckSquare, bg: '#e11d48', fg: '#ffffff' },
  sechsnimmt: { icon: Flame, bg: '#ea580c', fg: '#ffffff' },
  sevenwonders: { icon: Landmark, bg: '#92400e', fg: '#ffffff' },
};

interface GameIconProps {
  gameId: string;
  customColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function GameIcon({ gameId, customColor, size = 'md' }: GameIconProps) {
  const meta = GAME_VISUALS[gameId as BuiltInGameId];
  const Icon = meta?.icon ?? (gameId.startsWith('custom:') ? Sparkles : Layers);
  const bg = customColor ?? meta?.bg ?? '#166534';
  const fg = meta?.fg ?? '#ffffff';

  const boxClass =
    size === 'sm'
      ? 'h-9 w-9 rounded-xl'
      : size === 'lg'
        ? 'h-12 w-12 rounded-2xl'
        : 'h-11 w-11 rounded-2xl';
  const iconClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center shadow-xs ${boxClass}`}
      style={{ backgroundColor: bg, color: fg }}
    >
      <Icon className={iconClass} strokeWidth={2.2} />
    </span>
  );
}
