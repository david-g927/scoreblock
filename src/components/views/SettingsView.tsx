import {
  Check,
  Cloud,
  CloudOff,
  Download,
  KeyRound,
  Keyboard,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { changeAccountPassword, logoutAccount } from '../../services/api';
import { useStore } from '../../store/useStore';
import { useToast } from '../../store/useToast';
import type { AppBackupData, DesignStyle, KeypadMode, ThemeMode } from '../../types/game';
import { AuthModal } from '../common/AuthModal';

interface DesignOption {
  id: DesignStyle;
  title: string;
  description: string;
  fontLabel: string;
  swatches: [string, string, string, string];
}

const DESIGN_OPTIONS: DesignOption[] = [
  {
    id: 'tabletop',
    title: 'Spieltisch & Papier',
    description: 'Warmes Spielblock-Papier, Filz-Akzente im Dark Mode und klassische Serif-Überschriften.',
    fontLabel: 'Fraunces + JetBrains Mono',
    swatches: ['#f6f2e9', '#fffdf8', '#166534', '#b45309'],
  },
  {
    id: 'studio',
    title: 'Studio Minimal',
    description: 'Gestochen scharf, viel Weißraum, feine Linien und ruhiger Fokus auf die Zahlen.',
    fontLabel: 'Space Grotesk + JetBrains Mono',
    swatches: ['#f8f9fb', '#ffffff', '#0f172a', '#2563eb'],
  },
  {
    id: 'arcade',
    title: 'Spieleabend',
    description: 'Verspielt, rund und farbenfroh mit kräftigen Akzenten und knackigen Touch-Flächen.',
    fontLabel: 'Fredoka + JetBrains Mono',
    swatches: ['#fcf8ff', '#ffffff', '#e11d48', '#f97316'],
  },
];

export function SettingsView() {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const designStyle = useStore((s) => s.designStyle);
  const setDesignStyle = useStore((s) => s.setDesignStyle);
  const wakeLockEnabled = useStore((s) => s.wakeLockEnabled);
  const setWakeLockEnabled = useStore((s) => s.setWakeLockEnabled);
  const keypadMode = useStore((s) => s.keypadMode);
  const setKeypadMode = useStore((s) => s.setKeypadMode);
  const exportBackup = useStore((s) => s.exportBackup);
  const importBackup = useStore((s) => s.importBackup);
  const resetAllData = useStore((s) => s.resetAllData);
  const authUser = useStore((s) => s.authUser);
  const setAuthUser = useStore((s) => s.setAuthUser);
  const serverSyncStatus = useStore((s) => s.serverSyncStatus);
  const setServerSyncStatus = useStore((s) => s.setServerSyncStatus);
  const showToast = useToast((s) => s.show);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Auth modal & password change
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const handleExport = () => {
    const data = exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scoreblock-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup erfolgreich als JSON heruntergeladen.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppBackupData;
      importBackup(parsed, 'merge');
      setStatusMsg(
        `Backup importiert (${parsed.matches?.length ?? 0} Partien, ${parsed.players?.length ?? 0} Spieler zusammengeführt).`,
      );
    } catch {
      setStatusMsg('Datei ist kein gültiges ScoreBlock-Backup.');
    }
    e.target.value = '';
  };

  const handleLogout = async () => {
    await logoutAccount();
    setAuthUser(null);
    setServerSyncStatus('local');
    resetAllData();
    setShowPasswordForm(false);
    showToast('Abgemeldet – lokale Ansicht geleert', 'info');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      await changeAccountPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setShowPasswordForm(false);
      showToast('Passwort erfolgreich geändert!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Passwortänderung fehlgeschlagen.');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="space-y-6 px-4 py-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Einstellungen</h1>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Konto, Design-Welten, Spieltisch-Optionen und Datensicherung.
        </p>
      </header>

      {/* Account & Multi-Device Sync */}
      <section aria-labelledby="account-heading" className="sb-surface space-y-3.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="account-heading" className="font-display text-base font-bold">
            Konto & Geräte-Sync
          </h2>
          {authUser ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              {serverSyncStatus === 'synced' ? 'Synchronisiert' : 'Angemeldet'}
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
            >
              <CloudOff className="h-3.5 w-3.5" aria-hidden="true" /> Nicht angemeldet
            </span>
          )}
        </div>

        {authUser ? (
          <div className="space-y-3">
            <div
              className="flex items-center justify-between gap-3 rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  <UserCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{authUser.username}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Dauerhaft per Cookie angemeldet – Daten auf allen Geräten synchron.
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowPasswordForm((v) => !v)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Passwort ändern
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/15 dark:border-rose-900 dark:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Abmelden
              </button>
            </div>

            {showPasswordForm && (
              <form
                onSubmit={handleChangePassword}
                className="space-y-2.5 rounded-2xl border p-3.5"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <label className="sr-only" htmlFor="cur-pw">
                  Aktuelles Passwort
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Aktuelles Passwort…"
                  className="sb-input w-full px-3 py-2 text-xs"
                />
                <label className="sr-only" htmlFor="new-pw">
                  Neues Passwort
                </label>
                <input
                  id="new-pw"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Neues Passwort (mind. 6 Zeichen)…"
                  className="sb-input w-full px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={pwBusy || newPassword.length < 6}
                  className="sb-btn-primary w-full py-2 text-xs font-bold disabled:opacity-40"
                >
                  {pwBusy ? 'Speichere…' : 'Neues Passwort speichern'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Mit einem kostenlosen ScoreBlock-Konto bleiben deine Spieler, Spielgruppen, Partien,
              Vorlagen und Design-Einstellungen über alle Handys und Browser synchron – du bleibst
              per Cookie automatisch angemeldet.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAuthModalMode('login')}
                className="sb-btn-primary flex items-center justify-center gap-1.5 py-3 text-xs font-bold"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" /> Anmelden
              </button>
              <button
                type="button"
                onClick={() => setAuthModalMode('register')}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" /> Konto erstellen
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Design World Picker */}
      <section aria-labelledby="design-heading" className="sb-surface space-y-3.5 p-4">
        <div>
          <h2 id="design-heading" className="font-display text-base font-bold">
            Design-Stil
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Wechsle jederzeit den kompletten Look – inklusive Farben, Schriften und Kartenform.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {DESIGN_OPTIONS.map((opt) => {
            const active = designStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDesignStyle(opt.id)}
                className="flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {opt.swatches.map((hex, i) => (
                        <span
                          key={i}
                          aria-hidden="true"
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {active && (
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-full"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold">{opt.title}</div>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {opt.description}
                  </p>
                </div>
                <div
                  className="mt-3 text-[11px] font-semibold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {opt.fontLabel}
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-1">
          <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Helligkeit
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['system', 'System', Monitor],
                ['light', 'Hell', Sun],
                ['dark', 'Dunkel', Moon],
              ] as [ThemeMode, string, typeof Sun][]
            ).map(([id, label, Icon]) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(id)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border py-3 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                    color: active ? 'var(--accent-soft-text)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Table Comfort */}
      <section className="sb-surface space-y-4 p-4">
        <h2 className="font-display text-base font-bold">Spieltisch-Komfort</h2>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Bildschirm wach halten</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Verhindert, dass sich das Display während einer aktiven Partie sperrt.
            </div>
          </div>
          <input
            type="checkbox"
            checked={wakeLockEnabled}
            onChange={(e) => setWakeLockEnabled(e.target.checked)}
            className="h-5 w-5 accent-[var(--accent)]"
          />
        </label>

        <div className="border-t pt-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-sm font-semibold">Zahlen-Tastenfeld (Touch)</div>
          <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Verwendet auf Handy &amp; Tablet ein eigenes In-App-Zahlenfeld statt der
            Gerätetastatur – verhindert iOS-Zoom und Ruckeln. Am Laptop bleibt die normale Tastatur
            aktiv.
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(
              [
                ['auto', 'Auto (Touch)', Smartphone],
                ['always', 'Immer', Keyboard],
                ['system', 'System', Monitor],
              ] as [KeypadMode, string, typeof Smartphone][]
            ).map(([id, label, Icon]) => {
              const active = keypadMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setKeypadMode(id)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                    color: active ? 'var(--accent-soft-text)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Backup Export / Import */}
      <section className="sb-surface space-y-3 p-4">
        <h2 className="font-display text-base font-bold">Datensicherung (JSON)</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="sb-btn-primary flex items-center justify-center gap-1.5 py-3 text-xs font-bold"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> Exportieren
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-bold transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Upload className="h-4 w-4" aria-hidden="true" /> Importieren
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          className="hidden"
        />
        {statusMsg && (
          <p
            role="status"
            aria-live="polite"
            className="rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
          >
            {statusMsg}
          </p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-rose-300/60 bg-rose-500/5 p-4 dark:border-rose-900/60">
        <h2 className="font-display text-base font-bold text-rose-600 dark:text-rose-400">
          Daten zurücksetzen
        </h2>
        <div className="mt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 rounded-xl border border-rose-300 px-4 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/10 dark:border-rose-800 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Alle Daten löschen
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                  setStatusMsg('Alle Daten wurden zurückgesetzt.');
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
              >
                Endgültig löschen
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold"
                style={{ backgroundColor: 'var(--bg-surface-muted)' }}
              >
                Abbrechen
              </button>
            </div>
          )}
        </div>
      </section>

      <AuthModal
        key={authModalMode ?? 'closed'}
        open={Boolean(authModalMode)}
        initialMode={authModalMode ?? 'login'}
        onClose={() => setAuthModalMode(null)}
      />
    </div>
  );
}
