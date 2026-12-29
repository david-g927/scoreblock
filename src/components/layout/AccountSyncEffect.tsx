import { useEffect, useRef } from 'react';
import {
  fetchAccountData,
  fetchAuthMe,
  readPreferencesCookie,
  saveAccountData,
  savePreferencesCookie,
} from '../../services/api';
import { useStore } from '../../store/useStore';

export function AccountSyncEffect() {
  const players = useStore((s) => s.players);
  const playerGroups = useStore((s) => s.playerGroups);
  const matches = useStore((s) => s.matches);
  const customTemplates = useStore((s) => s.customTemplates);
  const theme = useStore((s) => s.theme);
  const designStyle = useStore((s) => s.designStyle);
  const wakeLockEnabled = useStore((s) => s.wakeLockEnabled);
  const keypadMode = useStore((s) => s.keypadMode);
  const authUser = useStore((s) => s.authUser);

  const importBackup = useStore((s) => s.importBackup);
  const applySettings = useStore((s) => s.applySettings);
  const setAuthUser = useStore((s) => s.setAuthUser);
  const setAuthChecked = useStore((s) => s.setAuthChecked);
  const setServerSyncStatus = useStore((s) => s.setServerSyncStatus);

  const hydratedUserIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // 1. Check persistent HttpOnly login cookie on initial load
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      const localBefore = useStore.getState();
      const localEmpty =
        localBefore.players.length === 0 &&
        localBefore.matches.length === 0 &&
        localBefore.customTemplates.length === 0;

      if (localEmpty) {
        const cookiePrefs = readPreferencesCookie();
        if (cookiePrefs) applySettings(cookiePrefs);
      }

      const me = await fetchAuthMe();
      if (cancelled) return;

      setAuthChecked(true);

      if (!me.reachable) {
        setServerSyncStatus('offline');
        return;
      }

      if (!me.authenticated || !me.user) {
        setAuthUser(null);
        setServerSyncStatus('local');
        return;
      }

      setAuthUser(me.user);
      const remote = await fetchAccountData();
      if (cancelled) return;

      if (remote && remote.exists) {
        const localState = useStore.getState();
        const isStillEmpty =
          localState.players.length === 0 &&
          localState.matches.length === 0 &&
          localState.customTemplates.length === 0;

        if (isStillEmpty) {
          importBackup(
            {
              version: 1,
              exportedAt: remote.updatedAt || new Date().toISOString(),
              players: remote.players,
              playerGroups: remote.playerGroups ?? [],
              matches: remote.matches,
              customTemplates: remote.customTemplates ?? [],
              settings: remote.settings ?? undefined,
            },
            'replace',
          );
        } else {
          const remoteNewerMatches = remote.matches.filter((rm) => {
            const lm = localState.matches.find((m) => m.id === rm.id);
            if (!lm) return true;
            return new Date(rm.updatedAt).getTime() > new Date(lm.updatedAt).getTime();
          });
          importBackup(
            {
              version: 1,
              exportedAt: remote.updatedAt || new Date().toISOString(),
              players: remote.players,
              playerGroups: remote.playerGroups ?? [],
              matches: remoteNewerMatches,
              customTemplates: remote.customTemplates ?? [],
              settings: remote.settings ?? undefined,
            },
            'merge',
          );
        }
      }

      hydratedUserIdRef.current = me.user.id;
      setServerSyncStatus('synced');
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [importBackup, applySettings, setAuthUser, setAuthChecked, setServerSyncStatus]);

  // Mark newly logged-in/registered user as hydrated so edits sync immediately
  useEffect(() => {
    if (authUser && hydratedUserIdRef.current !== authUser.id) {
      hydratedUserIdRef.current = authUser.id;
    } else if (!authUser) {
      hydratedUserIdRef.current = null;
    }
  }, [authUser]);

  // 2. Keep preferences cookie updated + push account data to server when logged in
  useEffect(() => {
    const currentSettings = { theme, designStyle, wakeLockEnabled, keypadMode };
    savePreferencesCookie(currentSettings);

    if (!authUser || hydratedUserIdRef.current !== authUser.id) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      const ok = await saveAccountData({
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
    authUser,
    players,
    playerGroups,
    matches,
    customTemplates,
    theme,
    designStyle,
    wakeLockEnabled,
    keypadMode,
    setServerSyncStatus,
  ]);

  return null;
}
