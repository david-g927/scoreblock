import { useState } from 'react';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { ThemeEffect } from './components/layout/ThemeEffect';
import { MatchSetupView } from './components/setup/MatchSetupView';
import { ActiveMatchesView } from './components/views/ActiveMatchesView';
import { HistoryView } from './components/views/HistoryView';
import { HomeView } from './components/views/HomeView';
import { MatchView } from './components/views/MatchView';
import { PlayersStatsView } from './components/views/PlayersStatsView';
import { SettingsView } from './components/views/SettingsView';
import type { CustomTemplate } from './types/game';

type Route =
  | { type: 'tab'; tab: NavTab }
  | { type: 'setup'; gameId: string; customTemplate?: CustomTemplate }
  | { type: 'match'; matchId: string; returnTab: NavTab };

export function App() {
  const [route, setRoute] = useState<Route>({ type: 'tab', tab: 'home' });

  const activeTab: NavTab = route.type === 'tab' ? route.tab : 'home';
  const hideNav = route.type !== 'tab';

  return (
    <>
      <ThemeEffect />
      <AppShell
        activeTab={activeTab}
        hideNav={hideNav}
        onSelectTab={(tab) => setRoute({ type: 'tab', tab })}
      >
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
    </>
  );
}

export default App;
