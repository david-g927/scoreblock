import { Coins, Dices, Pause, Play, RotateCcw, Shuffle, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { MatchPlayer } from '../../types/game';
import { Modal } from './Modal';
import { PlayerAvatar } from './PlayerAvatar';

interface TableToolsModalProps {
  open: boolean;
  onClose: () => void;
  players?: MatchPlayer[];
  onApplyStarterAsDealer?: (playerIndex: number) => void;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.14, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.5);
    });
  } catch {
    // ignore audio restrictions
  }
}

function DieFace({ value, sides }: { value: number; sides: number }) {
  if (sides !== 6) {
    return (
      <div
        className="font-score flex h-14 w-14 items-center justify-center rounded-2xl border text-xl font-bold shadow-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
      >
        {value}
      </div>
    );
  }

  const pipCoords: Record<number, [number, number][]> = {
    1: [[24, 24]],
    2: [[14, 14], [34, 34]],
    3: [[14, 14], [24, 24], [34, 34]],
    4: [[14, 14], [34, 14], [14, 34], [34, 34]],
    5: [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]],
    6: [[14, 12], [34, 12], [14, 24], [34, 24], [14, 36], [34, 36]],
  };

  return (
    <svg
      width={56}
      height={56}
      viewBox="0 0 48 48"
      aria-label={`Würfel zeigt ${value}`}
      className="rounded-2xl border shadow-xs"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
      }}
    >
      {(pipCoords[value] ?? []).map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={3.6} fill="var(--text-primary)" />
      ))}
    </svg>
  );
}

export function TableToolsModal({
  open,
  onClose,
  players = [],
  onApplyStarterAsDealer,
}: TableToolsModalProps) {
  const [tab, setTab] = useState<'starter' | 'dice' | 'timer' | 'coin'>(
    players.length > 0 ? 'starter' : 'dice',
  );

  // Starter picker state
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);

  // Dice state
  const [diceCount, setDiceCount] = useState(2);
  const [diceSides, setDiceSides] = useState(6);
  const [rolls, setRolls] = useState<number[]>([4, 6]);

  // Timer state
  const [timerPreset, setTimerPreset] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Coin state
  const [coinResult, setCoinResult] = useState<'Kopf' | 'Zahl' | null>(null);
  const [coinFlips, setCoinFlips] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const rollDice = (count = diceCount, sides = diceSides) => {
    const next = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
    setRolls(next);
  };

  const pickRandomStarter = () => {
    if (players.length === 0 || spinning) return;
    setSpinning(true);
    let ticks = 0;
    const maxTicks = 10;
    const iv = window.setInterval(() => {
      ticks++;
      const idx = Math.floor(Math.random() * players.length);
      setPickedIndex(idx);
      if (ticks >= maxTicks) {
        window.clearInterval(iv);
        setSpinning(false);
      }
    }, 70);
  };

  const flipCoin = () => {
    setCoinFlips((c) => c + 1);
    setCoinResult(Math.random() < 0.5 ? 'Kopf' : 'Zahl');
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const diceSum = rolls.reduce((a, b) => a + b, 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Spieltisch-Werkzeuge"
      subtitle="Startspieler, Würfel, Zug-Timer & Münzwurf"
    >
      <div className="space-y-4">
        {/* Tool Tabs */}
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['starter', 'Start', Shuffle],
              ['dice', 'Würfel', Dices],
              ['timer', 'Timer', Timer],
              ['coin', 'Münze', Coins],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface-muted)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Starter Picker */}
        {tab === 'starter' && (
          <div className="space-y-4 py-2 text-center">
            {players.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Starte eine Partie, um direkt einen Startspieler aus deiner Runde auszulosen.
              </p>
            ) : (
              <>
                <div
                  className="rounded-2xl border p-6"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {pickedIndex !== null && players[pickedIndex] ? (
                    <div className="flex flex-col items-center gap-2">
                      <PlayerAvatar
                        name={players[pickedIndex].name}
                        color={players[pickedIndex].color}
                        size="lg"
                      />
                      <div className="font-display text-2xl font-bold">
                        {players[pickedIndex].name}
                      </div>
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                        {spinning ? 'Lose aus…' : 'fängt an!'}
                      </span>
                    </div>
                  ) : (
                    <p className="py-4 text-sm" style={{ color: 'var(--text-muted)' }}>
                      Tippe unten auf Auslosen – unter {players.length} Spielern.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={pickRandomStarter}
                    className="sb-btn-primary flex flex-1 items-center justify-center gap-2 py-3 text-sm font-bold"
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                    {pickedIndex === null ? 'Startspieler auslosen' : 'Nochmal auslosen'}
                  </button>
                  {pickedIndex !== null && !spinning && onApplyStarterAsDealer && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyStarterAsDealer(pickedIndex);
                        onClose();
                      }}
                      className="rounded-xl border px-4 py-3 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                      }}
                    >
                      Als Geber setzen
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Dice Roller */}
        {tab === 'dice' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setDiceCount(n);
                      rollDice(n, diceSides);
                    }}
                    className="h-9 w-9 rounded-xl border text-xs font-bold"
                    style={{
                      backgroundColor: diceCount === n ? 'var(--accent)' : 'var(--bg-surface-muted)',
                      borderColor: diceCount === n ? 'var(--accent)' : 'var(--border-subtle)',
                      color: diceCount === n ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    }}
                  >
                    {n}×
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {[6, 10, 20].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setDiceSides(s);
                      rollDice(diceCount, s);
                    }}
                    className="rounded-xl border px-2.5 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: diceSides === s ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                      borderColor: diceSides === s ? 'var(--accent)' : 'var(--border-subtle)',
                      color: diceSides === s ? 'var(--accent-soft-text)' : 'var(--text-secondary)',
                    }}
                  >
                    W{s}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex flex-col items-center gap-4 rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex flex-wrap justify-center gap-3">
                {rolls.map((val, idx) => (
                  <DieFace key={idx} value={val} sides={diceSides} />
                ))}
              </div>
              <div className="font-score text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                Summe: <span className="text-lg">{diceSum}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => rollDice()}
              className="sb-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-bold"
            >
              <Dices className="h-4 w-4" aria-hidden="true" /> Würfeln ({diceCount}× W{diceSides})
            </button>
          </div>
        )}

        {/* Turn Timer */}
        {tab === 'timer' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-1.5">
              {[30, 60, 90, 120, 300].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerPreset(sec);
                    setRemaining(sec);
                  }}
                  className="rounded-xl border px-3 py-1.5 text-xs font-bold"
                  style={{
                    backgroundColor: timerPreset === sec ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                    borderColor: timerPreset === sec ? 'var(--accent)' : 'var(--border-subtle)',
                    color: timerPreset === sec ? 'var(--accent-soft-text)' : 'var(--text-secondary)',
                  }}
                >
                  {sec >= 60 ? `${sec / 60} min` : `${sec} s`}
                </button>
              ))}
            </div>

            <div
              className="rounded-2xl border p-6 text-center"
              style={{
                backgroundColor: remaining === 0 ? 'var(--gold-soft)' : 'var(--bg-surface-muted)',
                borderColor: remaining === 0 ? 'var(--gold-border)' : 'var(--border-subtle)',
              }}
            >
              <div className="font-score text-5xl font-bold tracking-tight">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${(remaining / Math.max(1, timerPreset)) * 100}%`,
                    backgroundColor: remaining <= 10 ? '#e11d48' : 'var(--accent)',
                  }}
                />
              </div>
              {remaining === 0 && (
                <p className="mt-2 text-xs font-bold" style={{ color: 'var(--gold)' }}>
                  Zeit abgelaufen!
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (remaining === 0) setRemaining(timerPreset);
                  setTimerRunning((r) => !r);
                }}
                className="sb-btn-primary flex flex-1 items-center justify-center gap-2 py-3 text-sm font-bold"
              >
                {timerRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Start
                  </>
                )}
              </button>
              <button
                type="button"
                aria-label="Timer zurücksetzen"
                onClick={() => {
                  setTimerRunning(false);
                  setRemaining(timerPreset);
                }}
                className="flex items-center justify-center rounded-xl border px-4 py-3"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Coin Flip */}
        {tab === 'coin' && (
          <div className="space-y-4 text-center">
            <div
              className="rounded-2xl border p-8"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div
                className="font-display mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 text-xl font-bold shadow-sm"
                style={{
                  backgroundColor: 'var(--gold-soft)',
                  borderColor: 'var(--gold-border)',
                  color: 'var(--gold)',
                }}
              >
                {coinResult ?? '?'}
              </div>
              {coinFlips > 0 && (
                <p className="mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Wurf #{coinFlips}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={flipCoin}
              className="sb-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-bold"
            >
              <Coins className="h-4 w-4" aria-hidden="true" /> Münze werfen
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
