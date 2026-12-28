import { Lock, LockOpen, X } from 'lucide-react';
import { useState } from 'react';
import { calcQwixxSummary } from '../../engine/scoring';
import { useStore } from '../../store/useStore';
import type { Match, QwixxColor } from '../../types/game';
import { PlayerAvatar } from '../common/PlayerAvatar';

const ROW_CONFIG: {
  color: QwixxColor;
  label: string;
  nums: number[];
  bg: string;
  tint: string;
  border: string;
}[] = [
  {
    color: 'red',
    label: 'Rot',
    nums: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    bg: '#dc2626',
    tint: 'rgba(220, 38, 38, 0.12)',
    border: 'rgba(220, 38, 38, 0.35)',
  },
  {
    color: 'yellow',
    label: 'Gelb',
    nums: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    bg: '#ca8a04',
    tint: 'rgba(202, 138, 4, 0.14)',
    border: 'rgba(202, 138, 4, 0.4)',
  },
  {
    color: 'green',
    label: 'Grün',
    nums: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
    bg: '#16a34a',
    tint: 'rgba(22, 163, 74, 0.12)',
    border: 'rgba(22, 163, 74, 0.35)',
  },
  {
    color: 'blue',
    label: 'Blau',
    nums: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
    bg: '#2563eb',
    tint: 'rgba(37, 99, 235, 0.12)',
    border: 'rgba(37, 99, 235, 0.35)',
  },
];

export function QwixxTracker({ match }: { match: Match }) {
  const toggleQwixxNumber = useStore((s) => s.toggleQwixxNumber);
  const toggleQwixxLock = useStore((s) => s.toggleQwixxLock);
  const setQwixxMisses = useStore((s) => s.setQwixxMisses);

  const [selectedPlayerId, setSelectedPlayerId] = useState(match.players[0]?.id ?? '');
  const activePlayer =
    match.players.find((p) => p.id === selectedPlayerId) ?? match.players[0];

  if (!activePlayer) return null;

  const sheet = match.qwixxState?.[activePlayer.id];
  const summary = calcQwixxSummary(sheet);
  const readOnly = match.status !== 'active';

  return (
    <div className="space-y-4">
      {/* Player Tabs */}
      {match.players.length > 1 && (
        <div className="score-table-scroll flex gap-2 overflow-x-auto pb-1">
          {match.players.map((p) => {
            const pSum = calcQwixxSummary(match.qwixxState?.[p.id]);
            const isActive = p.id === activePlayer.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlayerId(p.id)}
                className="flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-surface)',
                  borderColor: isActive ? 'var(--accent)' : 'var(--border-subtle)',
                  color: isActive ? 'var(--accent-fg)' : 'var(--text-primary)',
                }}
              >
                <PlayerAvatar name={p.name} color={p.color} size="xs" />
                <span>{p.name}</span>
                <span className="font-score opacity-85">{pSum.total}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 4 Colored Qwixx Rows */}
      <div className="sb-surface space-y-3 p-3.5 sm:p-4">
        {ROW_CONFIG.map((row) => {
          const checked = sheet?.rows?.[row.color] ?? [];
          const locked = Boolean(sheet?.locks?.[row.color]);
          const maxCheckedIdx = checked.reduce(
            (best, val) => Math.max(best, row.nums.indexOf(val)),
            -1,
          );
          const canLock = checked.length >= 5;

          return (
            <div
              key={row.color}
              className="rounded-2xl border p-2.5"
              style={{ backgroundColor: row.tint, borderColor: row.border }}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: row.bg }}
                  />
                  <span className="text-xs font-bold">{row.label}</span>
                </div>
                <span className="font-score text-xs font-bold">
                  {summary.rowCounts[row.color]}× → {summary.rowPoints[row.color]} Pkt.
                </span>
              </div>

              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                {row.nums.map((num, idx) => {
                  const isChecked = checked.includes(num);
                  const isSkipped = !isChecked && idx < maxCheckedIdx;
                  const isLast = idx === row.nums.length - 1;
                  const blockedLast = isLast && !isChecked && !canLock;

                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={readOnly}
                      aria-label={`${row.label} ${num}${isChecked ? ' angekreuzt' : ''}`}
                      aria-pressed={isChecked}
                      onClick={() => toggleQwixxNumber(match.id, activePlayer.id, row.color, num)}
                      className="font-score relative flex h-11 items-center justify-center rounded-xl border text-sm font-bold transition-transform active:scale-95 disabled:cursor-default"
                      style={{
                        backgroundColor: isChecked ? row.bg : 'var(--bg-surface)',
                        borderColor: isChecked ? row.bg : row.border,
                        color: isChecked ? '#ffffff' : 'var(--text-primary)',
                        opacity: isSkipped ? 0.35 : blockedLast ? 0.6 : 1,
                      }}
                    >
                      <span>{num}</span>
                      {isChecked && (
                        <X
                          aria-hidden="true"
                          className="pointer-events-none absolute h-7 w-7 opacity-40"
                          strokeWidth={2.8}
                        />
                      )}
                    </button>
                  );
                })}

                {/* Lock Bonus Cross */}
                <button
                  type="button"
                  disabled={readOnly}
                  aria-label={`Reihe ${row.label} abschließen (${locked ? 'geschlossen' : 'offen'})`}
                  aria-pressed={locked}
                  onClick={() => toggleQwixxLock(match.id, activePlayer.id, row.color)}
                  className="flex h-11 items-center justify-center rounded-xl border transition-transform active:scale-95 disabled:cursor-default"
                  style={{
                    backgroundColor: locked ? row.bg : 'var(--bg-surface)',
                    borderColor: row.border,
                    color: locked ? '#ffffff' : 'var(--text-muted)',
                    opacity: !locked && !canLock ? 0.5 : 1,
                  }}
                  title="Reihe abschließen (+1 Zusatzkreuz, ab 5 Kreuzen)"
                >
                  {locked ? (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <LockOpen className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          );
        })}

        {/* Fehlwürfe (-5 each) & Breakdown */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold">Fehlwürfe (−5):</span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((n) => {
                const active = (sheet?.misses ?? 0) >= n;
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={readOnly}
                    aria-label={`Fehlwurf ${n}`}
                    aria-pressed={active}
                    onClick={() =>
                      setQwixxMisses(
                        match.id,
                        activePlayer.id,
                        active && (sheet?.misses ?? 0) === n ? n - 1 : n,
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-xl border text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: active ? '#e11d48' : 'var(--bg-surface)',
                      borderColor: active ? '#e11d48' : 'var(--border-strong)',
                      color: active ? '#ffffff' : 'var(--text-muted)',
                    }}
                  >
                    {active ? <X className="h-4 w-4" aria-hidden="true" /> : '−5'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="font-score text-sm font-bold">
            Gesamt:{' '}
            <span className="text-xl" style={{ color: 'var(--accent)' }}>
              {summary.total}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
