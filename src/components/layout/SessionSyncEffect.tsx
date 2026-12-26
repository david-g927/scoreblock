import { useEffect, useRef } from 'react';
import {
  fetchServerSession,
  getBrowserSessionId,
  saveServerSession,
} from '../../services/api';
import { useStore } from '../../store/useStore';

export function SessionSyncEffect() {
  const players = useStore((s) => s.players);
  const matches = useStore((s) => s.matches);
  const customTemplates = useStore((s) => s.customTemplates);
  const importBackup = useStore((s) => s.importBackup);
  const setServerSyncStatus = useStore((s) => s.setServerSyncStatus);

  const hydratedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // 1. Initial sync on mount for this browser's session ID
  useEffect(() => {
    let cancelled = false;
    const sessionId = getBrowserSessionId();

    const init = async () => {
      const remote = await fetchServerSession(sessionId);
      if (cancelled) return;

      if (!remote) {
        setServerSyncStatus('offline');
        hydratedRef.current = true;
        return;
      }

      const localState = useStore.getState();
      const localEmpty =
        localState.players.length === 0 &&
        localState.matches.length === 0 &&
        localState.customTemplates.length === 0;

      if (remote.exists) {
        if (localEmpty) {
          importBackup(
            {
              version: 1,
              exportedAt: remote.updatedAt || new Date().toISOString(),
              players: remote.players,
              matches: remote.matches,
              customTemplates: remote.customTemplates ?? [],
            },
            'replace',
          );
        } else {
          // Merge remote into local without overwriting newer local matches
          const remoteNewerMatches = remote.matches.filter((rm) => {
            const lm = localState.matches.find((m) => m.id === rm.id);
            if (!lm) return true;
            return new Date(rm.updatedAt).getTime() > new Date(lm.updatedAt).getTime();
          });
          if (remoteNewerMatches.length > 0 || remote.players.length > 0) {
            importBackup(
              {
                version: 1,
                exportedAt: remote.updatedAt || new Date().toISOString(),
                players: remote.players,
                matches: remoteNewerMatches,
                customTemplates: remote.customTemplates ?? [],
              },
              'merge',
            );
          }
        }
      }

      hydratedRef.current = true;
      setServerSyncStatus('synced');

      // Ensure server has the latest merged state
      const after = useStore.getState();
      if (
        after.players.length > 0 ||
        after.matches.length > 0 ||
        after.customTemplates.length > 0
      ) {
        const ok = await saveServerSession(
          {
            players: after.players,
            matches: after.matches,
            customTemplates: after.customTemplates,
          },
          sessionId,
        );
        if (!cancelled) setServerSyncStatus(ok ? 'synced' : 'offline');
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [importBackup, setServerSyncStatus]);

  // 2. Debounced push to server whenever session data changes
  useEffect(() => {
    if (!hydratedRef.current) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      const ok = await saveServerSession({
        players,
        matches,
        customTemplates,
      });
      setServerSyncStatus(ok ? 'synced' : 'offline');
    }, 350);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [players, matches, customTemplates, setServerSyncStatus]);

  return null;
}
