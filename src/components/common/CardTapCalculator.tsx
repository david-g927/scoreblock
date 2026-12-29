import { RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';

export interface TapCardDef {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  bg?: string;
  fg?: string;
}

interface CardTapCalculatorProps {
  cards: TapCardDef[];
  currentValue: number;
  onChange: (nextTotal: number, tappedCards: TapCardDef[]) => void;
  columns?: 5 | 6 | 7;
  hint?: string;
}

export function CardTapCalculator({
  cards,
  currentValue,
  onChange,
  columns = 5,
  hint,
}: CardTapCalculatorProps) {
  const [tapped, setTapped] = useState<TapCardDef[]>([]);

  const applyList = (next: TapCardDef[]) => {
    setTapped(next);
    const sum = next.reduce((acc, c) => acc + c.value, 0);
    onChange(sum, next);
  };

  const addCard = (card: TapCardDef) => {
    applyList([...tapped, card]);
  };

  const removeAt = (idx: number) => {
    const next = [...tapped];
    next.splice(idx, 1);
    applyList(next);
  };

  const undoLast = () => {
    if (tapped.length === 0) return;
    applyList(tapped.slice(0, -1));
  };

  const clearAll = () => {
    applyList([]);
  };

  const gridClass =
    columns === 7
      ? 'grid-cols-5 sm:grid-cols-7'
      : columns === 6
        ? 'grid-cols-4 sm:grid-cols-6'
        : 'grid-cols-4 sm:grid-cols-5';

  return (
    <div
      className="space-y-2.5 rounded-xl border p-2.5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Tapped Cards Summary Strip */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {tapped.length === 0 ? (
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {hint ?? 'Karten antippen – Summe wird automatisch berechnet'}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              {tapped.map((c, idx) => (
                <button
                  key={`${c.id}_${idx}`}
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label={`Karte ${c.label} entfernen`}
                  title="Antippen zum Entfernen"
                  className="font-score inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold transition-transform active:scale-95"
                  style={{
                    backgroundColor: c.bg ?? 'var(--accent-soft)',
                    color: c.fg ?? 'var(--accent-soft-text)',
                  }}
                >
                  {c.label}
                  <span className="opacity-70">×</span>
                </button>
              ))}
              <span
                className="font-score ml-1 text-[11px] font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                ({tapped.length}× = {currentValue})
              </span>
            </div>
          )}
        </div>

        {tapped.length > 0 && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={undoLast}
              aria-label="Letzte angetippte Karte rückgängig"
              title="Letzte Karte rückgängig"
              className="flex h-7 w-7 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={clearAll}
              aria-label="Alle angetippten Karten leeren"
              title="Alle leeren"
              className="flex h-7 w-7 items-center justify-center rounded-lg border text-rose-500"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Card Buttons Grid */}
      <div className={`grid gap-1.5 ${gridClass}`}>
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => addCard(card)}
            className="flex min-h-10 flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition-transform active:scale-95"
            style={{
              backgroundColor: card.bg ?? 'var(--bg-surface-muted)',
              borderColor: card.bg ? 'rgba(0,0,0,0.12)' : 'var(--border-subtle)',
              color: card.fg ?? 'var(--text-primary)',
            }}
          >
            <span className="font-score text-sm font-bold leading-none">{card.label}</span>
            {card.sublabel && (
              <span className="mt-0.5 text-[9px] font-semibold leading-none opacity-85">
                {card.sublabel}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
