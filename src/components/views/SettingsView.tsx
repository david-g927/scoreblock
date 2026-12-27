import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Monitor,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  fetchServerSession,
  getBrowserSessionId,
  isValidSessionId,
  setBrowserSessionId,
} from '../../services/api';
import { useStore } from '../../store/useStore';
import type { AppBackupData, DesignStyle, ThemeMode } from '../../types/game';

interface DesignOption {
  id: DesignStyle;
  title: string;
  description: string;
  fontLabel: string;
  swatches: [string, string, string, string]; // app, card, accent, gold/secondary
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
  const exportBackup = useStore((s) => s.exportBackup);
  const importBackup = useStore((s) => s.importBackup);
  const resetAllData = useStore((s) => s.resetAllData);
  const serverSyncStatus = useStore((s) => s.serverSyncStatus);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sessionId, setSessionIdState] = useState(() => getBrowserSessionId());
  const [copiedSession, setCopiedSession] = useState(false);
  const [switchInput, setSwitchInput] = useState('');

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

  return (
    <div className="space-y-6 px-4 py-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Einstellungen</h1>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Design, Spielgruppen, Partien und Optionen werden per Cookie und Server-Session gespeichert.
        </p>
      </header>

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
                  {/* Palette preview strip */}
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

        {/* Light / Dark / System */}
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

      {/* Browser Session & Cookie Sync */}
      <section aria-labelledby="session-heading" className="sb-surface space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="session-heading" className="font-display text-base font-bold">
            Browser-Session & Synchronisierung
          </h2>
          {serverSyncStatus === 'synced' ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" /> Synchronisiert
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
            >
              <CloudOff className="h-3.5 w-3.5" aria-hidden="true" /> Nur lokal
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Deine Session-ID wird als Cookie gespeichert. Wenn du sie in einem anderen Browser
          eingibst, werden alle Spielgruppen, Partien, Vorlagen und Design-Einstellungen automatisch
          übernommen.
        </p>

        <div className="flex items-center gap-2">
          <code
            translate="no"
            className="font-score min-w-0 flex-1 truncate rounded-xl border px-3 py-2.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {sessionId}
          </code>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(sessionId).catch(() => {});
              setCopiedSession(true);
              window.setTimeout(() => setCopiedSession(false), 2000);
            }}
            className="sb-btn-primary flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold"
          >
            {copiedSession ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedSession ? 'Kopiert' : 'Kopieren'}
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const next = switchInput.trim();
            if (!isValidSessionId(next)) {
              setStatusMsg('Ungültige Session-ID (mindestens 16 Zeichen, nur Buchstaben, Zahlen, - oder _).');
              return;
            }
            const remote = await fetchServerSession(next);
            setBrowserSessionId(next);
            setSessionIdState(next);
            if (remote?.exists) {
              importBackup(
                {
                  version: 1,
                  exportedAt: remote.updatedAt || new Date().toISOString(),
                  players: remote.players,
                  matches: remote.matches,
                  customTemplates: remote.customTemplates ?? [],
                  settings: remote.settings,
                },
                'replace',
              );
              setStatusMsg(
                `Session geladen (${remote.players.length} Spieler, ${remote.matches.length} Partien inkl. Design-Einstellungen).`,
              );
            } else {
              resetAllData();
              setStatusMsg(`Auf neue Session ${next} gewechselt.`);
            }
            setSwitchInput('');
          }}
          className="flex gap-2 pt-1"
        >
          <label htmlFor="switch-session-input" className="sr-only">
            Session-ID eines anderen Browsers laden
          </label>
          <input
            id="switch-session-input"
            name="sessionId"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={switchInput}
            onChange={(e) => setSwitchInput(e.target.value)}
            placeholder="Session-ID aus anderem Browser einfügen…"
            className="sb-input min-w-0 flex-1 px-3 py-2.5 text-xs"
          />
          <button
            type="submit"
            disabled={!switchInput.trim()}
            className="shrink-0 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            Laden
          </button>
        </form>
      </section>

      {/* Table Comfort */}
      <section className="sb-surface space-y-3 p-4">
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
          Lokale Daten zurücksetzen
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
                  setStatusMsg('Alle Daten dieser Session wurden zurückgesetzt.');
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
    </div>
  );
}
