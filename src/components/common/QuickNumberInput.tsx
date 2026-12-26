import { Calculator } from 'lucide-react';
import { useState } from 'react';
import { evaluateScoreExpression } from '../../engine/calculator';
import type { QuickButtonDef } from '../../types/game';

interface QuickNumberInputProps {
  value: number;
  onChange: (val: number) => void;
  quickButtons?: QuickButtonDef[];
  allowNegative?: boolean;
  placeholder?: string;
  compact?: boolean;
}

export function QuickNumberInput({
  value,
  onChange,
  quickButtons = [],
  allowNegative = true,
  placeholder = '0',
  compact = false,
}: QuickNumberInputProps) {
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
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm font-bold text-slate-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            title="Vorzeichen wechseln"
          >
            +/−
          </button>
        )}
        <div className="relative flex-1">
          <input
            type="text"
            inputMode="text"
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
            className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 text-right font-bold tabular-nums text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white ${
              compact ? 'h-10 text-base' : 'h-11 text-lg'
            }`}
          />
          {isExpression && evaluated !== null && (
            <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Calculator className="h-3 w-3" />= {evaluated}
            </span>
          )}
        </div>
      </div>

      {quickButtons.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => applyButton(btn)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                btn.op === 'mul'
                  ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
                  : btn.op === 'set'
                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300'
                    : btn.value < 0
                      ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-900/40 dark:text-rose-300'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/40 dark:text-indigo-300'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
