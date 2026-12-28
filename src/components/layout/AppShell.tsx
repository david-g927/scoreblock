import { BarChart3, Gamepad2, History, PlayCircle, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { useStore } from '../../store/useStore';

export type NavTab = 'home' | 'active' | 'history' | 'players' | 'settings';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hideNav?: boolean;
  children: ReactNode;
}

export function AppShell({ activeTab, onSelectTab, hideNav, children }: AppShellProps) {
  const activeCount = useStore((s) =>
    s.matches.reduce((count, m) => (m.status === 'active' ? count + 1 : count), 0),
  );

  const navItems: { id: NavTab; label: string; icon: typeof Gamepad2; badge?: number }[] = [
    { id: 'home', label: 'Spiele', icon: Gamepad2 },
    { id: 'active', label: 'Laufend', icon: PlayCircle, badge: activeCount || undefined },
    { id: 'history', label: 'Verlauf', icon: History },
    { id: 'players', label: 'Spieler', icon: BarChart3 },
    { id: 'settings', label: 'Optionen', icon: Settings },
  ];

  return (
    <div className="min-h-dvh overflow-x-clip">
      <main className={`mx-auto max-w-4xl ${hideNav ? '' : 'pb-28'}`}>{children}</main>

      {!hideNav && (
        <nav
          aria-label="Hauptnavigation"
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5"
        >
          <div
            className="mx-auto flex max-w-xl items-center justify-around rounded-2xl border px-1.5 py-1.5 backdrop-blur-md"
            style={{
              backgroundColor: 'var(--bg-nav)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className="relative flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--accent-soft-text)' : 'var(--text-muted)',
                  }}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                    {item.badge !== undefined && (
                      <span
                        className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-score text-[10px] font-bold"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
