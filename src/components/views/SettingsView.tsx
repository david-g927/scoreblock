import { Download, Monitor, Moon, Sun, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../store/useStore';
import type { AppBackupData, ThemeMode } from '../../types/game';

export function SettingsView() {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const wakeLockEnabled = useStore((s) => s.wakeLockEnabled);
  const setWakeLockEnabled = useStore((s) => s.setWakeLockEnabled);
  const exportBackup = useStore((s) => s.exportBackup);
  const importBackup = useStore((s) => s.importBackup);
  const resetAllData = useStore((s) => s.resetAllData);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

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
      setStatusMsg('Fehler: Datei ist kein gültiges ScoreBlock-Backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5 p-4">
      <header className="pt-1">
        <h1 className="text-2xl font-black">Einstellungen</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Alle Daten bleiben offline auf diesem Gerät gespeichert.
        </p>
      </header>

      {/* Theme */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold">Erscheinungsbild</h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['system', 'System', Monitor],
              ['light', 'Hell', Sun],
              ['dark', 'Dunkel', Moon],
            ] as [ThemeMode, string, typeof Sun][]
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className={`flex flex-col items-center gap-1.5 rounded-xl border py-3 text-xs font-bold transition ${
                theme === id
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Table Comfort */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold">Spieltisch-Komfort</h2>
        <label className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Bildschirm wach halten (Wake Lock)</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Verhindert, dass sich das Handy während einer laufenden Partie sperrt.
            </div>
          </div>
          <input
            type="checkbox"
            checked={wakeLockEnabled}
            onChange={(e) => setWakeLockEnabled(e.target.checked)}
            className="h-5 w-5 accent-indigo-600"
          />
        </label>
      </section>

      {/* Backup Export / Import */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold">Datensicherung (JSON)</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" /> Exportieren
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Upload className="h-4 w-4" /> Importieren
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
          <p className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
            {statusMsg}
          </p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
        <h2 className="text-sm font-bold text-rose-700 dark:text-rose-400">Daten zurücksetzen</h2>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-bold text-rose-600 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-400"
          >
            <Trash2 className="h-4 w-4" /> Alle lokalen Daten löschen
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setConfirmReset(false);
                setStatusMsg('Alle lokalen Daten wurden gelöscht.');
              }}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
            >
              Ja, wirklich alles löschen
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-xl bg-slate-200 px-3 py-2 text-xs font-semibold dark:bg-slate-800"
            >
              Abbrechen
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
