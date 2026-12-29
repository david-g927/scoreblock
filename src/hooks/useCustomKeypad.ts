import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';

/**
 * Returns true on phones/tablets without a fine pointer (mouse/trackpad).
 * Respects user override in Settings (`auto` | `always` | `system`).
 */
export function useCustomKeypadEnabled(): boolean {
  const mode = useStore((s) => s.keypadMode);
  const [isCoarseTouch, setIsCoarseTouch] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: none) and (pointer: coarse)');
    const onChange = () => setIsCoarseTouch(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (mode === 'always') return true;
  if (mode === 'system') return false;
  return isCoarseTouch;
}
