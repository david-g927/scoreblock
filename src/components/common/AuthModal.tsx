import { LogIn, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { loginAccount, registerAccount } from '../../services/api';
import { useStore } from '../../store/useStore';
import { useToast } from '../../store/useToast';
import { Modal } from './Modal';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
}

export function AuthModal({ open, initialMode = 'login', onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordRepeat, setPasswordRepeat] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setAuthUser = useStore((s) => s.setAuthUser);
  const setServerSyncStatus = useStore((s) => s.setServerSyncStatus);
  const importBackup = useStore((s) => s.importBackup);
  const resetAllData = useStore((s) => s.resetAllData);
  const showToast = useToast((s) => s.show);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (trimmedUser.length < 3) {
      setError('Benutzername muss mindestens 3 Zeichen haben.');
      return;
    }
    if (password.length < 6) {
      setError('Passwort muss mindestens 6 Zeichen lang sein.');
      return;
    }
    if (mode === 'register' && password !== passwordRepeat) {
      setError('Die beiden Passwörter stimmen nicht überein.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const state = useStore.getState();
        const res = await registerAccount(trimmedUser, password, {
          players: state.players,
          playerGroups: state.playerGroups,
          matches: state.matches,
          customTemplates: state.customTemplates,
          settings: {
            theme: state.theme,
            designStyle: state.designStyle,
            wakeLockEnabled: state.wakeLockEnabled,
            keypadMode: state.keypadMode,
          },
        });
        setAuthUser(res.user);
        setServerSyncStatus('synced');
        showToast(`Konto „${res.user.username}“ erstellt & angemeldet!`);
        onClose();
      } else {
        const res = await loginAccount(trimmedUser, password);
        setAuthUser(res.user);
        setServerSyncStatus('synced');
        if (res.data?.exists) {
          importBackup(
            {
              version: 1,
              exportedAt: res.data.updatedAt || new Date().toISOString(),
              players: res.data.players,
              playerGroups: res.data.playerGroups ?? [],
              matches: res.data.matches,
              customTemplates: res.data.customTemplates ?? [],
              settings: res.data.settings ?? undefined,
            },
            'replace',
          );
        } else {
          resetAllData();
        }
        showToast(`Willkommen zurück, ${res.user.username}!`);
        onClose();
      }
      setPassword('');
      setPasswordRepeat('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vorgang fehlgeschlagen.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'login' ? 'Anmelden' : 'Konto erstellen'}
      subtitle="Synchronisiere Spielgruppen, Partien und Design-Einstellungen auf allen Geräten"
    >
      <div className="space-y-4">
        {/* Mode Switcher */}
        <div
          className="grid grid-cols-2 gap-1.5 rounded-2xl p-1"
          style={{ backgroundColor: 'var(--bg-surface-muted)' }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors"
            style={{
              backgroundColor: mode === 'login' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'login' ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: mode === 'login' ? 'var(--shadow-card)' : 'none',
            }}
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Anmelden
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors"
            style={{
              backgroundColor: mode === 'register' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'register' ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: mode === 'register' ? 'var(--shadow-card)' : 'none',
            }}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Registrieren
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="auth-username"
              className="mb-1 block text-xs font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              Benutzername
            </label>
            <input
              id="auth-username"
              name="username"
              type="text"
              autoComplete="username"
              spellCheck={false}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="z.B. david…"
              className="sb-input w-full px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              Passwort
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mindestens 6 Zeichen…"
              className="sb-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-password-repeat"
                className="mb-1 block text-xs font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                Passwort wiederholen
              </label>
              <input
                id="auth-password-repeat"
                name="passwordRepeat"
                type="password"
                autoComplete="new-password"
                required
                value={passwordRepeat}
                onChange={(e) => setPasswordRepeat(e.target.value)}
                placeholder="Passwort bestätigen…"
                className="sb-input w-full px-3.5 py-2.5 text-sm"
              />
              <p className="mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Deine aktuell lokal gespeicherten Spieler, Partien und Einstellungen werden direkt
                in dein neues Konto übernommen.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-900 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="sb-btn-primary w-full py-3 text-sm font-bold disabled:opacity-50"
          >
            {submitting
              ? mode === 'login'
                ? 'Melde an…'
                : 'Erstelle Konto…'
              : mode === 'login'
                ? 'Anmelden & Daten laden'
                : 'Konto erstellen'}
          </button>

          <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Du bleibst in diesem Browser per geschütztem Cookie dauerhaft angemeldet.
          </p>
        </form>
      </div>
    </Modal>
  );
}
