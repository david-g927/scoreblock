import { useEffect } from 'react';
import { useStore } from '../../store/useStore';
import type { DesignStyle } from '../../types/game';

const THEME_COLORS: Record<DesignStyle, { light: string; dark: string }> = {
  tabletop: { light: '#f6f2e9', dark: '#0c1612' },
  studio: { light: '#f8f9fb', dark: '#090b10' },
  arcade: { light: '#fcf8ff', dark: '#0f0d1c' },
};

export function ThemeEffect() {
  const theme = useStore((s) => s.theme);
  const designStyle = useStore((s) => s.designStyle);

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && mq.matches);
      root.classList.toggle('dark', isDark);
      root.setAttribute('data-design', designStyle);
      root.style.colorScheme = isDark ? 'dark' : 'light';

      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', THEME_COLORS[designStyle][isDark ? 'dark' : 'light']);
      }
    };

    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme, designStyle]);

  return null;
}
