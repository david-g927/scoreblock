import { Calculator, Grid3x3 } from 'lucide-react';
import { useState } from 'react';
import { evaluateScoreExpression } from '../../engine/calculator';
import { useCustomKeypadEnabled } from '../../hooks/useCustomKeypad';
import { useKeypad } from '../../store/useKeypad';
import type { QuickButtonDef } from '../../types/game';

interface QuickNumberInputProps {
  value: number;
  onChange: (val: number) => void;
  quickButtons?: QuickButtonDef[];
  allowNegative?: boolean;
  placeholder?: string;
  compact?: boolean;
  label?: string;
}

export function QuickNumberInput({
  value,
  onChange,
  quickButtons = [],
  allowNegative = true,
  placeholder = '0',
  compact = false,
  label = 'Punkte',
}: QuickNumberInputProps) {
  const useCustomKeypad = useCustomKeypadEnabled();
  const [expr, setExpr] = useState<string>(value === 0 ? '' : String(value));
  const [editingText, setEditingText] = useState(false);

  const displayed = editingText ? expr : value === 0 ? '' : String(value);
  const evaluated = editingText ? evaluateScoreExpression(expr) : value;
  const isExpression = editingText && /[+\-*/×÷()]/.test(expr.slice(1));

  const commitValue = (next: number) => {
    const finalVal = allowNegative ? next : Math.max(0, next);
    onChange(finalVal);
    setExpr(finalVal === 0 ? '' : String(finalVal));
    setEditingText(false);
  };

  const applyButton = (btn: QuickButtonDef) => {
    const base = evaluated ?? value;
    if (btn.op === 'add') commitValue(base + btn.value);
    else if (btn.op === 'mul') commitValue(base * btn.value);
    else if (btn.op === 'set') commitValue(btn.value);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        {allowNegative && (
          <button
            type="button"
            onClick={() => commitValue(-(evaluated ?? value))}
            aria-label="Vorzeichen wechseln"
            title="Vorzeichen wechseln"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            +/−
          </button>
        )}
        <div className="relative flex-1">
          {useCustomKeypad ? (
            <button
              type="button"
              aria-label={`${label} eingeben (Tastenfeld öffnen)`}
              onClick={() =>
                useKeypad.getState().open({
                  label,
                  initialValue: value,
                  allowNegative,
                  quickButtons,
                  onChange: (next) => commitValue(next),
                })
              }
              className={`sb-input font-score flex w-full touch-manipulation items-center justify-between px-3.5 font-bold ${
                compact ? 'h-10 text-base' : 'h-11 text-lg'
              }`}
            >
              <Grid3x3
                className="h-4 w-4 shrink-0 opacity-45"
                aria-hidden="true"
                style={{ color: 'var(--text-muted)' }}
              />
              <span
                className="truncate text-right"
                style={value === 0 ? { color: 'var(--text-muted)', fontWeight: 500 } : undefined}
              >
                {value === 0 ? placeholder : value}
              </span>
            </button>
          ) : (
            <>
              <input
                type="text"
                inputMode="text"
                aria-label={`${label} eingeben`}
                value={displayed}
                placeholder={placeholder}
                onFocus={() => {
                  setEditingText(true);
                  setExpr(value === 0 ? '' : String(value));
                }}
                onChange={(e) => {
                  const raw = e.target.value;
                  setEditingText(true);
                  setExpr(raw);
                  const parsed = evaluateScoreExpression(raw);
                  if (parsed !== null) {
                    onChange(allowNegative ? parsed : Math.max(0, parsed));
                  } else if (raw.trim() === '') {
                    onChange(0);
                  }
                }}
                onBlur={() => {
                  const parsed = evaluateScoreExpression(expr);
                  if (parsed !== null) {
                    commitValue(parsed);
                  } else {
                    setEditingText(false);
                  }
                }}
                className={`sb-input font-score w-full px-3.5 text-right font-bold ${
                  compact ? 'h-10 text-base' : 'h-11 text-lg'
                }`}
              />
              {isExpression && evaluated !== null && (
                <span
                  className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md px-1.5 py-0.5 font-score text-xs font-semibold"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
                >
                  <Calculator className="h-3 w-3" aria-hidden="true" />= {evaluated}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {quickButtons.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickButtons.map((btn) => {
            const isMul = btn.op === 'mul';
            const isSet = btn.op === 'set';
            const isNeg = btn.op === 'add' && btn.value < 0;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyButton(btn)}
                className="font-score rounded-lg px-2.5 py-1.5 text-xs font-bold transition-transform active:scale-95"
                style={
                  isMul
                    ? { backgroundColor: 'var(--gold-soft)', color: 'var(--gold)' }
                    : isSet
                      ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }
                      : isNeg
                        ? { backgroundColor: 'rgba(225, 29, 72, 0.12)', color: '#e11d48' }
                        : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }
                }
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
