import { useCustomKeypadEnabled } from '../../hooks/useCustomKeypad';
import { useKeypad } from '../../store/useKeypad';

interface TouchNumberInputProps {
  id?: string;
  value: number | null;
  onChange: (val: number | null) => void;
  label: string;
  allowNegative?: boolean;
  min?: number;
  max?: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  autoFocusOnDesktop?: boolean;
  showZero?: boolean;
  align?: 'left' | 'center' | 'right';
}

export function TouchNumberInput({
  id,
  value,
  onChange,
  label,
  allowNegative = false,
  min,
  max,
  disabled = false,
  placeholder = '0',
  className = 'sb-input font-score w-full px-2 py-2 text-center text-sm font-bold',
  autoFocusOnDesktop = false,
  showZero = false,
  align = 'center',
}: TouchNumberInputProps) {
  const useCustomKeypad = useCustomKeypadEnabled();

  const clamp = (n: number) => {
    let next = allowNegative ? n : Math.max(0, n);
    if (typeof min === 'number') next = Math.max(min, next);
    if (typeof max === 'number') next = Math.min(max, next);
    return next;
  };

  if (useCustomKeypad) {
    const isEmpty = value === null || (!showZero && value === 0);
    const alignClass =
      align === 'right' ? 'justify-end' : align === 'left' ? 'justify-start' : 'justify-center';

    return (
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={label}
        onClick={() => {
          useKeypad.getState().open({
            label,
            initialValue: value ?? 0,
            allowNegative,
            onChange: (n) => onChange(clamp(n)),
          });
        }}
        className={`flex touch-manipulation items-center ${alignClass} disabled:opacity-40 ${className}`}
      >
        <span style={isEmpty ? { color: 'var(--text-muted)', fontWeight: 500 } : undefined}>
          {isEmpty ? placeholder : value}
        </span>
      </button>
    );
  }

  return (
    <input
      id={id}
      type="number"
      aria-label={label}
      min={typeof min === 'number' ? min : allowNegative ? undefined : 0}
      max={max}
      disabled={disabled}
      autoFocus={autoFocusOnDesktop}
      value={value === null ? '' : !showZero && value === 0 ? '' : value}
      placeholder={placeholder}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') {
          onChange(null);
          return;
        }
        const parsed = Number(raw);
        if (!Number.isNaN(parsed)) {
          onChange(clamp(parsed));
        }
      }}
      className={className}
    />
  );
}
