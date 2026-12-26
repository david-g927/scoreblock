interface PlayerAvatarProps {
  name: string;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function PlayerAvatar({ name, color, size = 'md' }: PlayerAvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

  const dims =
    size === 'xs'
      ? 'h-5 w-5 text-[10px]'
      : size === 'sm'
        ? 'h-7 w-7 text-xs'
        : size === 'lg'
          ? 'h-11 w-11 text-base'
          : 'h-9 w-9 text-xs';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-xs ${dims}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
}
