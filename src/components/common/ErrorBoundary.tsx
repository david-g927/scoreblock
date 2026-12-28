import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unbekannter Fehler in der Ansicht',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ScoreBlock ErrorBoundary]', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div className="sb-surface max-w-md space-y-4 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold">Etwas ist schiefgelaufen</h1>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Deine gespeicherten Spielstände sind sicher. Lade die Ansicht neu, um weiterzuspielen.
            </p>
            {this.state.message && (
              <p
                className="font-score mt-2 rounded-xl px-3 py-2 text-[11px]"
                style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-secondary)' }}
              >
                {this.state.message}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="flex-1 rounded-xl border py-2.5 text-xs font-bold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              Erneut versuchen
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="sb-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Neu laden
            </button>
          </div>
        </div>
      </div>
    );
  }
}
