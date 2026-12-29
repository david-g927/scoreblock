import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { NumericKeypadHost } from './components/common/NumericKeypadHost';
import { ToastHost } from './components/common/Toast';
import { AccountSyncEffect } from './components/layout/AccountSyncEffect';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { ThemeEffect } from './components/layout/ThemeEffect';
import { MatchSetupView } from './components/setup/MatchSetupView';
import { ActiveMatchesView } from './components/views/ActiveMatchesView';
import { HistoryView } from './components/views/HistoryView';
import { HomeView } from './components/views/HomeView';
import { LiveShareView } from './components/views/LiveShareView';
import { MatchView } from './components/views/MatchView';
import { PlayersStatsView } from './components/views/PlayersStatsView';
import { SettingsView } from './components/views/SettingsView';
import type { CustomTemplate } from './types/game';

type Route =
  | { type: 'tab'; tab: NavTab }
  | { type: 'setup'; gameId: string; customTemplate?: CustomTemplate }
  | { type: 'match'; matchId: string; returnTab: NavTab }
  | { type: 'live'; code: string };

function parseLiveCodeFromLocation(): string | null {
  const pathMatch = window.location.pathname.match(/\/live\/([a-zA-Z0-9]{6})\/?$/);
  if (pathMatch) return pathMatch[1].toUpperCase();

  const params = new URLSearchParams(window.location.search);
  const qLive = params.get('live');
  if (qLive && /^[a-zA-Z0-9]{6}$/.test(qLive.trim())) {
    return qLive.trim().toUpperCase();
  }

  const hashMatch = window.location.hash.match(/^#\/?live\/([a-zA-Z0-9]{6})$/);
  if (hashMatch) return hashMatch[1].toUpperCase();

  return null;
}

export function App() {
  const [route, setRoute] = useState<Route>(() => {
    const initialLive = parseLiveCodeFromLocation();
    return initialLive ? { type: 'live', code: initialLive } : { type: 'tab', tab: 'home' };
  });

  useEffect(() => {
    const onPopState = () => {
      const code = parseLiveCodeFromLocation();
      if (code) {
        setRoute({ type: 'live', code });
      } else {
        setRoute((cur) => (cur.type === 'live' ? { type: 'tab', tab: 'home' } : cur));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openLiveRoute = (code: string) => {
    const normalized = code.trim().toUpperCase();
    const base = import.meta.env.BASE_URL || '/';
    const prefix = base.endsWith('/') ? base.slice(0, -1) : base;
    window.history.pushState({}, '', `${prefix}/live/${normalized}`);
    setRoute({ type: 'live', code: normalized });
  };

  const exitLiveRoute = () => {
    const base = import.meta.env.BASE_URL || '/';
    window.history.pushState({}, '', base);
    setRoute({ type: 'tab', tab: 'home' });
  };

  const activeTab: NavTab = route.type === 'tab' ? route.tab : 'home';
  const hideNav = route.type !== 'tab';

  return (
    <ErrorBoundary>
      <ThemeEffect />
      <AccountSyncEffect />
      <ToastHost />
      <NumericKeypadHost />
      <AppShell
        activeTab={activeTab}
        hideNav={hideNav}
        onSelectTab={(tab) => setRoute({ type: 'tab', tab })}
      >
        {route.type === 'live' && (
          <LiveShareView code={route.code} onExit={exitLiveRoute} />
        )}

        {route.type === 'setup' && (
          <MatchSetupView
            gameId={route.gameId}
            customTemplate={route.customTemplate}
            onBack={() => setRoute({ type: 'tab', tab: 'home' })}
            onStartMatch={(matchId) => setRoute({ type: 'match', matchId, returnTab: 'active' })}
          />
        )}

        {route.type === 'match' && (
          <MatchView
            matchId={route.matchId}
            onBack={() => setRoute({ type: 'tab', tab: route.returnTab })}
            onRematch={(newId) =>
              setRoute({ type: 'match', matchId: newId, returnTab: 'active' })
            }
          />
        )}

        {route.type === 'tab' && route.tab === 'home' && (
          <HomeView
            onSelectGame={(gameId, customTemplate) =>
              setRoute({ type: 'setup', gameId, customTemplate })
            }
            onOpenMatch={(matchId) => setRoute({ type: 'match', matchId, returnTab: 'home' })}
            onOpenLiveCode={openLiveRoute}
          />
        )}

        {route.type === 'tab' && route.tab === 'active' && (
          <ActiveMatchesView
            onOpenMatch={(matchId) => setRoute({ type: 'match', matchId, returnTab: 'active' })}
            onGoHome={() => setRoute({ type: 'tab', tab: 'home' })}
          />
        )}

        {route.type === 'tab' && route.tab === 'history' && (
          <HistoryView
            onOpenMatch={(matchId) => setRoute({ type: 'match', matchId, returnTab: 'history' })}
          />
        )}

        {route.type === 'tab' && route.tab === 'players' && <PlayersStatsView />}

        {route.type === 'tab' && route.tab === 'settings' && <SettingsView />}
      </AppShell>
    </ErrorBoundary>
  );
}

export default App;
