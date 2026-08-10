import type { MatchRecord } from '../../types/workspace';
import type { MatchTotals, PlayerMatchStats } from '../match-summary';
import {
  canvasToPngBlob,
  downloadBlob,
  type SaveReportCardResult
} from './reportCard';
import { slugFilename } from './download';

export const MATCH_CARD_WIDTH = 1080;

/** Vertical rhythm for the player list on the share card. */
export function matchResultCardRowMetrics(playerCount: number): { rowH: number; rowGap: number } {
  if (playerCount > 10) return { rowH: 54, rowGap: 62 };
  if (playerCount > 6) return { rowH: 58, rowGap: 66 };
  return { rowH: 70, rowGap: 78 };
}

/** Canvas height grows with the full team list — no hard player cap. */
export function matchResultCardHeight(playerCount: number): number {
  const pad = 56;
  const chipY = pad + 310 + 240;
  const listStart = chipY + 170;
  const { rowGap } = matchResultCardRowMetrics(playerCount);
  const listHeight = playerCount === 0 ? 60 : playerCount * rowGap;
  return Math.ceil(listStart + listHeight + 80);
}

export const MATCH_CARD_HEIGHT = matchResultCardHeight(9);

export type MatchResultCardInput = {
  teamName: string;
  seasonName: string;
  accent: string;
  match: MatchRecord;
  setsFor: number;
  setsAgainst: number;
  totals: MatchTotals;
  leaders: PlayerMatchStats[];
  dateLabel: string;
  venueLabel: string;
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace('#', '').trim();
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(239,51,64,${alpha})`;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function buildMatchResultLine(input: {
  teamName: string;
  opponent: string;
  setsFor: number;
  setsAgainst: number;
  sets: MatchRecord['sets'];
  winner: MatchRecord['winner'];
}): string {
  const opponent = input.opponent || 'Opponent';
  const verb =
    input.winner === 'home' ? 'def.' : input.winner === 'away' ? 'fell to' : 'vs';
  const setScores = (input.sets ?? [])
    .map((set) => `${set.homeScore}–${set.awayScore}`)
    .join(', ');
  const score = `${input.setsFor}–${input.setsAgainst}`;
  return setScores
    ? `${input.teamName} ${verb} ${opponent} ${score} (${setScores})`
    : `${input.teamName} ${verb} ${opponent} ${score}`;
}

export function drawMatchResultCard(
  input: MatchResultCardInput,
  target?: HTMLCanvasElement
): HTMLCanvasElement {
  const { teamName, seasonName, accent, match, setsFor, setsAgainst, totals, leaders, dateLabel, venueLabel } =
    input;
  const roster = leaders;
  const cardHeight = matchResultCardHeight(roster.length);
  const canvas = target ?? document.createElement('canvas');
  canvas.width = MATCH_CARD_WIDTH;
  canvas.height = cardHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pad = 56;
  const opponent = match.opponent || 'Opponent';
  const won = match.winner === 'home';
  const lost = match.winner === 'away';

  const bg = ctx.createLinearGradient(0, 0, MATCH_CARD_WIDTH, cardHeight);
  bg.addColorStop(0, '#1a1d24');
  bg.addColorStop(0.5, '#12141a');
  bg.addColorStop(1, '#0c0e12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, MATCH_CARD_WIDTH, cardHeight);

  const glow = ctx.createRadialGradient(MATCH_CARD_WIDTH * 0.85, 90, 20, MATCH_CARD_WIDTH * 0.85, 90, 380);
  glow.addColorStop(0, hexToRgba(accent, 0.34));
  glow.addColorStop(1, hexToRgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, MATCH_CARD_WIDTH, cardHeight);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('SCOREFLOW COACH', pad, pad + 8);

  ctx.fillStyle = hexToRgba(accent, 0.95);
  ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(won ? 'WIN' : lost ? 'LOSS' : 'RESULT', pad, pad + 58);

  ctx.fillStyle = '#f4f5f7';
  ctx.font = '800 64px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(truncate(ctx, teamName, MATCH_CARD_WIDTH - pad * 2), pad, pad + 128);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 34px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('vs', pad, pad + 178);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 52px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(truncate(ctx, opponent, MATCH_CARD_WIDTH - pad * 2), pad, pad + 236);

  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.font = '600 26px system-ui, -apple-system, Segoe UI, sans-serif';
  const meta = [seasonName, dateLabel, venueLabel].filter(Boolean).join(' · ');
  ctx.fillText(truncate(ctx, meta, MATCH_CARD_WIDTH - pad * 2), pad, pad + 280);

  // Score panel
  const panelY = pad + 310;
  roundRect(ctx, pad, panelY, MATCH_CARD_WIDTH - pad * 2, 210, 28);
  ctx.fillStyle = 'rgba(5,6,9,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '800 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('SETS', pad + 36, panelY + 46);

  ctx.fillStyle = '#fff';
  ctx.font = '900 110px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(`${setsFor}–${setsAgainst}`, pad + 36, panelY + 155);

  const sets = match.sets ?? [];
  let pillX = pad + 420;
  const pillY = panelY + 70;
  sets.forEach((set) => {
    const label = `S${set.number} ${set.homeScore}–${set.awayScore}`;
    ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
    const tw = ctx.measureText(label).width + 28;
    roundRect(ctx, pillX, pillY, tw, 44, 12);
    ctx.fillStyle =
      set.winner === 'home'
        ? hexToRgba(accent, 0.35)
        : set.winner === 'away'
          ? 'rgba(255,255,255,0.08)'
          : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, pillX + 14, pillY + 29);
    pillX += tw + 12;
  });
  if (sets.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('No set records', pad + 420, panelY + 100);
  }

  // Metrics
  const metrics: Array<[string, string]> = [
    ['Kills', String(totals.kills)],
    ['Aces', String(totals.aces)],
    ['Digs', String(totals.digs)],
    ['Blocks', String(totals.soloBlocks + totals.blockTouches)],
    ['Assists', String(totals.assists)],
    ['Errors', String(totals.attackErrors + totals.serveErrors)]
  ];
  const chipY = panelY + 240;
  const chipGap = 16;
  const chipW = (MATCH_CARD_WIDTH - pad * 2 - chipGap * 5) / 6;
  metrics.forEach(([label, value], index) => {
    const x = pad + index * (chipW + chipGap);
    roundRect(ctx, x, chipY, chipW, 110, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '700 18px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 14, chipY + 34);
    ctx.fillStyle = '#fff';
    ctx.font = '800 40px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(value, x + 14, chipY + 84);
  });

  // Full team roster — court + bench, including zeros (not a top-N leaders list)
  let y = chipY + 150;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('TEAM', pad, y);
  y += 20;

  const { rowH, rowGap } = matchResultCardRowMetrics(roster.length);
  if (roster.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('No players on this match yet', pad, y + 40);
  } else {
    roster.forEach((player, index) => {
      const rowY = y + index * rowGap;
      roundRect(ctx, pad, rowY, MATCH_CARD_WIDTH - pad * 2, rowH, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
      const name = `#${player.number} ${player.name}`;
      const textY = rowY + Math.round(rowH * 0.62);
      ctx.fillText(truncate(ctx, name, 500), pad + 22, textY);
      const line = `${player.kills}K · ${player.aces}A · ${player.digs}D · ${player.soloBlocks + player.blockTouches}B`;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
      const lw = ctx.measureText(line).width;
      ctx.fillText(line, MATCH_CARD_WIDTH - pad - 22 - lw, textY);
    });
  }

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Match result · ScoreFlow Coach', pad, cardHeight - 40);

  return canvas;
}

export async function saveMatchResultCard(input: MatchResultCardInput): Promise<SaveReportCardResult> {
  const canvas = drawMatchResultCard(input);
  const blob = await canvasToPngBlob(canvas);
  const filename = `${slugFilename(input.teamName)}-vs-${slugFilename(input.match.opponent || 'opponent')}-result.png`;
  const file = new File([blob], filename, { type: 'image/png' });
  const line = buildMatchResultLine({
    teamName: input.teamName,
    opponent: input.match.opponent,
    setsFor: input.setsFor,
    setsAgainst: input.setsAgainst,
    sets: input.match.sets,
    winner: input.match.winner
  });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        files: [file],
        title: `${input.teamName} vs ${input.match.opponent || 'Opponent'}`,
        text: line
      });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
    }
  }

  downloadBlob(filename, blob);
  return 'downloaded';
}
