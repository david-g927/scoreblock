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
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <main className={`mx-auto max-w-4xl ${hideNav ? '' : 'pb-24'}`}>{children}</main>

      {!hideNav && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex max-w-4xl items-center justify-around px-1 py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <div className="relative">
                    <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
                    {item.badge !== undefined && (
                      <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </div>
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
