import { CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../store/useToast';

export function ToastHost() {
  const toasts = useToast((s) => s.toasts);
  const dismiss = useToast((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="sb-modal-panel pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-lg"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: t.tone === 'success' ? 'var(--accent)' : 'var(--border-strong)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-elevated)',
          }}
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
          )}
          <span className="leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Hinweis schließen"
            className="ml-1 rounded-lg p-1 opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
