import { BookOpen, Sparkles } from 'lucide-react';
import { GAME_RULES } from '../../data/gameRules';
import type { Match } from '../../types/game';
import { Modal } from './Modal';

interface GameRulesModalProps {
  open: boolean;
  match: Match;
  onClose: () => void;
}

export function GameRulesModal({ open, match, onClose }: GameRulesModalProps) {
  const rules = GAME_RULES[match.gameId] ?? GAME_RULES.general;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={rules.title}
      subtitle="Kurzregeln & Punkte-Spickzettel"
    >
      <div className="space-y-4">
        <div
          className="rounded-2xl border p-3.5 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--accent-soft-text)',
          }}
        >
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Spielziel
          </div>
          <p className="font-medium">{rules.goal}</p>
        </div>

        <div className="space-y-2">
          <h3 className="font-display text-sm font-bold">Wertung & Punkte</h3>
          <ul className="space-y-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {rules.scoring.map((line, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl px-3 py-2"
                style={{ backgroundColor: 'var(--bg-surface-muted)' }}
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {rules.specials && rules.specials.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold">Sonderkarten & Details</h3>
            <div className="space-y-2">
              {rules.specials.map((sp) => (
                <div
                  key={sp.label}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="text-xs font-bold">{sp.label}</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {sp.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {rules.tip && (
          <div
            className="flex items-start gap-2 rounded-xl border p-3 text-xs font-medium"
            style={{
              backgroundColor: 'var(--gold-soft)',
              borderColor: 'var(--gold-border)',
              color: 'var(--text-primary)',
            }}
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--gold)' }} aria-hidden="true" />
            <span>{rules.tip}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}
