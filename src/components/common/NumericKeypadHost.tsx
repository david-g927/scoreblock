import { Check, Delete, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { evaluateScoreExpression } from '../../engine/calculator';
import { useKeypad } from '../../store/useKeypad';
import type { QuickButtonDef } from '../../types/game';

export function NumericKeypadHost() {
  const session = useKeypad((s) => s.session);
  const close = useKeypad((s) => s.close);

  if (!session) return null;

  // Remount inner pad whenever a new field opens so initial state stays cleanly synced
  return <KeypadPanel key={`${session.label}_${session.initialValue}`} session={session} onClose={close} />;
}

function KeypadPanel({
  session,
  onClose,
}: {
  session: NonNullable<ReturnType<typeof useKeypad.getState>['session']>;
  onClose: () => void;
}) {
  const [expr, setExpr] = useState<string>(
    session.initialValue === 0 ? '' : String(session.initialValue),
  );
  // First digit tap replaces initial non-zero value if untouched (calculator feel)
  const [fresh, setFresh] = useState(session.initialValue !== 0);

  const evaluated = expr.trim() === '' ? 0 : evaluateScoreExpression(expr);
  const isComplexExpr = /[+\-*/×÷]/.test(expr.slice(1));

  const commit = (nextExpr: string, nextFresh = false) => {
    setExpr(nextExpr);
    setFresh(nextFresh);
    const parsed = nextExpr.trim() === '' ? 0 : evaluateScoreExpression(nextExpr);
    if (parsed !== null) {
      const clamped = session.allowNegative ? parsed : Math.max(0, parsed);
      session.onChange(clamped);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const appendDigit = (digit: string) => {
    if (fresh) {
      commit(digit, false);
    } else {
      commit(expr === '0' ? digit : `${expr}${digit}`, false);
    }
  };

  const appendOperator = (op: '+' | '-' | '×') => {
    if (!expr) {
      if (op === '-' && session.allowNegative) commit('-', false);
      return;
    }
    const last = expr[expr.length - 1];
    if ('+-×'.includes(last)) {
      commit(`${expr.slice(0, -1)}${op}`, false);
    } else {
      commit(`${expr}${op}`, false);
    }
  };

  const handleBackspace = () => {
    if (fresh) {
      commit('', false);
      return;
    }
    if (!expr) return;
    commit(expr.slice(0, -1), false);
  };

  const handleClear = () => {
    commit('', false);
  };

  const handleToggleSign = () => {
    if (!session.allowNegative) return;
    const base = evaluated ?? 0;
    const next = -base;
    commit(next === 0 ? '' : String(next), false);
  };

  const applyQuick = (btn: QuickButtonDef) => {
    const base = evaluated ?? 0;
    let next = base;
    if (btn.op === 'add') next = base + btn.value;
    else if (btn.op === 'mul') next = base * btn.value;
    else if (btn.op === 'set') next = btn.value;
    if (!session.allowNegative) next = Math.max(0, next);
    commit(next === 0 ? '' : String(next), false);
  };

  const handleDone = () => {
    if (evaluated !== null) {
      const clamped = session.allowNegative ? evaluated : Math.max(0, evaluated);
      session.onChange(clamped);
    }
    onClose();
  };

  const keyBtnBase =
    'flex h-13 touch-manipulation items-center justify-center rounded-2xl border font-score text-xl font-bold select-none transition-transform active:scale-95';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tastenfeld für ${session.label}`}
      className="fixed inset-0 z-[65] flex touch-manipulation flex-col justify-end overscroll-contain bg-black/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDone();
      }}
    >
      <div
        className="sb-modal-panel mx-auto w-full max-w-md rounded-t-3xl border-t px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-elevated)',
        }}
      >
        {/* Top Bar: Field Label + Display */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              {session.label}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-score truncate text-2xl font-bold">
                {expr || '0'}
              </span>
              {isComplexExpr && evaluated !== null && (
                <span
                  className="font-score rounded-lg px-2 py-0.5 text-sm font-bold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-soft-text)',
                  }}
                >
                  = {session.allowNegative ? evaluated : Math.max(0, evaluated)}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tastenfeld schließen"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-secondary)' }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Optional Quick Action Row */}
        {session.quickButtons && session.quickButtons.length > 0 && (
          <div className="score-table-scroll mb-3 flex gap-1.5 overflow-x-auto pb-0.5">
            {session.quickButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyQuick(btn)}
                className="font-score shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold active:scale-95"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}

        {/* 4x4 Tactile Keypad */}
        <div className="grid grid-cols-4 gap-2">
          {['7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => appendDigit(d)}
              className={keyBtnBase}
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Löschen"
            className={keyBtnBase}
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Delete className="h-5 w-5" aria-hidden="true" />
          </button>

          {['4', '5', '6'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => appendDigit(d)}
              className={keyBtnBase}
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => appendOperator('+')}
            aria-label="Plus"
            className={keyBtnBase}
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-soft-text)',
            }}
          >
            +
          </button>

          {['1', '2', '3'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => appendDigit(d)}
              className={keyBtnBase}
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => appendOperator('-')}
            aria-label="Minus"
            className={keyBtnBase}
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-soft-text)',
            }}
          >
            −
          </button>

          {session.allowNegative ? (
            <button
              type="button"
              onClick={handleToggleSign}
              aria-label="Vorzeichen wechseln"
              className={`${keyBtnBase} text-base`}
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              +/−
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Leeren"
              className={`${keyBtnBase} text-base`}
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              C
            </button>
          )}
          <button
            type="button"
            onClick={() => appendDigit('0')}
            className={keyBtnBase}
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => appendOperator('×')}
            aria-label="Mal"
            className={keyBtnBase}
            style={{
              backgroundColor: 'var(--gold-soft)',
              borderColor: 'var(--gold-border)',
              color: 'var(--gold)',
            }}
          >
            ×
          </button>
          <button
            type="button"
            onClick={handleDone}
            aria-label="Eingabe übernehmen"
            className="sb-btn-primary flex h-13 items-center justify-center gap-1 text-base font-bold"
          >
            <Check className="h-5 w-5" aria-hidden="true" /> OK
          </button>
        </div>

        {session.allowNegative && (
          <button
            type="button"
            onClick={handleClear}
            className="mt-2 w-full rounded-xl py-1.5 text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Eingabe auf 0 zurücksetzen (C)
          </button>
        )}
      </div>
    </div>
  );
}
