import { getStandings } from './scoring';
import type { Match } from '../types/game';

/**
 * Formats a clean, ready-to-paste text summary (e.g. for WhatsApp / Signal game groups).
 */
export function formatMatchSummaryText(match: Match): string {
  const standings = getStandings(match);
  const dateStr = new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(match.finishedAt ?? match.updatedAt));

  const statusLabel = match.status === 'finished' ? 'Endstand' : 'Zwischenstand';
  const lines: string[] = [
    `${match.title} – ${statusLabel} (${dateStr})`,
  ];
  if (match.rounds.length > 0) {
    lines.push(`Runden: ${match.rounds.length}`);
  }
  lines.push('');

  for (const s of standings) {
    const valueLabel =
      match.gameId === 'blitz31'
        ? s.secondaryLabel ?? `${s.total} Leben`
        : s.secondaryLabel
          ? `${s.secondaryLabel} (${s.total} Pkt.)`
          : `${s.total} Pkt.`;
    lines.push(`${s.rank}. ${s.player.name}: ${valueLabel}`);
  }

  return lines.join('\n');
}

/**
 * Builds a CSV export for round-based matches (UTF-8 with BOM for Excel compatibility).
 */
export function buildMatchCsv(match: Match): string {
  const escapeCsv = (val: string | number) => {
    const s = String(val);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const headers = ['Runde', ...match.players.map((p) => p.name)];
  const rows: string[] = [headers.map(escapeCsv).join(';')];

  for (const r of match.rounds) {
    rows.push(
      [`R${r.roundNumber}`, ...match.players.map((p) => r.scores[p.id] ?? 0)]
        .map(escapeCsv)
        .join(';'),
    );
  }

  const standings = getStandings(match);
  const totalMap = Object.fromEntries(standings.map((s) => [s.player.id, s.total]));
  rows.push(['Gesamt', ...match.players.map((p) => totalMap[p.id] ?? 0)].map(escapeCsv).join(';'));

  return '\uFEFF' + rows.join('\n');
}
