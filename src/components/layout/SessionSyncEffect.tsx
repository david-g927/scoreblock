import { useEffect, useRef } from 'react';
import {
  fetchServerSession,
  getBrowserSessionId,
  readPreferencesCookie,
  savePreferencesCookie,
  saveServerSession,
} from '../../services/api';
import { useStore } from '../../store/useStore';

export function SessionSyncEffect() {
  const players = useStore((s) => s.players);
  const playerGroups = useStore((s) => s.playerGroups);
  const matches = useStore((s) => s.matches);
  const customTemplates = useStore((s) => s.customTemplates);
  const theme = useStore((s) => s.theme);
  const designStyle = useStore((s) => s.designStyle);
  const wakeLockEnabled = useStore((s) => s.wakeLockEnabled);
  const importBackup = useStore((s) => s.importBackup);
  const applySettings = useStore((s) => s.applySettings);
  const setServerSyncStatus = useStore((s) => s.setServerSyncStatus);

  const hydratedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // 1. Initial sync on mount: cookie prefs fallback + server session hydration
  useEffect(() => {
    let cancelled = false;
    const sessionId = getBrowserSessionId();

    const init = async () => {
      const localBefore = useStore.getState();
      const localEmpty =
        localBefore.players.length === 0 &&
        localBefore.matches.length === 0 &&
        localBefore.customTemplates.length === 0;

      // If localStorage was cleared, restore prefs from cookie right away
      if (localEmpty) {
        const cookiePrefs = readPreferencesCookie();
        if (cookiePrefs) applySettings(cookiePrefs);
      }

      const remote = await fetchServerSession(sessionId);
      if (cancelled) return;

      if (!remote) {
        setServerSyncStatus('offline');
        hydratedRef.current = true;
        return;
      }

      const localState = useStore.getState();
      const isStillEmpty =
        localState.players.length === 0 &&
        localState.matches.length === 0 &&
        localState.customTemplates.length === 0;

      if (remote.exists) {
        if (isStillEmpty) {
          importBackup(
            {
              version: 1,
              exportedAt: remote.updatedAt || new Date().toISOString(),
              players: remote.players,
              playerGroups: remote.playerGroups ?? [],
              matches: remote.matches,
              customTemplates: remote.customTemplates ?? [],
              settings: remote.settings,
            },
            'replace',
          );
        } else {
          const remoteNewerMatches = remote.matches.filter((rm) => {
            const lm = localState.matches.find((m) => m.id === rm.id);
            if (!lm) return true;
            return new Date(rm.updatedAt).getTime() > new Date(lm.updatedAt).getTime();
          });
          if (
            remoteNewerMatches.length > 0 ||
            remote.players.length > 0 ||
            (remote.playerGroups?.length ?? 0) > 0 ||
            remote.settings
          ) {
            importBackup(
              {
                version: 1,
                exportedAt: remote.updatedAt || new Date().toISOString(),
                players: remote.players,
                playerGroups: remote.playerGroups ?? [],
                matches: remoteNewerMatches,
                customTemplates: remote.customTemplates ?? [],
                settings: remote.settings,
              },
              'merge',
            );
          }
        }
      }

      hydratedRef.current = true;
      setServerSyncStatus('synced');

      const after = useStore.getState();
      savePreferencesCookie({
        theme: after.theme,
        designStyle: after.designStyle,
        wakeLockEnabled: after.wakeLockEnabled,
      });

      const ok = await saveServerSession(
        {
          players: after.players,
          playerGroups: after.playerGroups,
          matches: after.matches,
          customTemplates: after.customTemplates,
          settings: {
            theme: after.theme,
            designStyle: after.designStyle,
            wakeLockEnabled: after.wakeLockEnabled,
          },
        },
        sessionId,
      );
      if (!cancelled) setServerSyncStatus(ok ? 'synced' : 'offline');
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [importBackup, applySettings, setServerSyncStatus]);

  // 2. Keep preferences cookie & server session synced on any change
  useEffect(() => {
    if (!hydratedRef.current) return;

    const currentSettings = { theme, designStyle, wakeLockEnabled };
    savePreferencesCookie(currentSettings);

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      const ok = await saveServerSession({
        players,
        playerGroups,
        matches,
        customTemplates,
        settings: currentSettings,
      });
      setServerSyncStatus(ok ? 'synced' : 'offline');
    }, 350);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [
    players,
    playerGroups,
    matches,
    customTemplates,
    theme,
    designStyle,
    wakeLockEnabled,
    setServerSyncStatus,
  ]);

  return null;
}
