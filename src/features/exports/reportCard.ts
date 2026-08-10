import type { SeasonReport } from '../reports';
import { formatPct } from '../reports';
import type { OpponentComparison } from './opponents';
import { slugFilename } from './download';

export type SeasonReportCardInput = {
  teamName: string;
  seasonName: string;
  accent: string;
  report: SeasonReport;
  opponents: OpponentComparison[];
};

export const REPORT_CARD_WIDTH = 1080;
export const REPORT_CARD_HEIGHT = 1350;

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

/** Draw a shareable season report card onto an existing canvas (or create one). */
export function drawSeasonReportCard(
  input: SeasonReportCardInput,
  target?: HTMLCanvasElement
): HTMLCanvasElement {
  const canvas = target ?? document.createElement('canvas');
  canvas.width = REPORT_CARD_WIDTH;
  canvas.height = REPORT_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { teamName, seasonName, accent, report, opponents } = input;
  const pad = 56;

  // Background
  const bg = ctx.createLinearGradient(0, 0, REPORT_CARD_WIDTH, REPORT_CARD_HEIGHT);
  bg.addColorStop(0, '#1a1d24');
  bg.addColorStop(0.45, '#12141a');
  bg.addColorStop(1, '#0c0e12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, REPORT_CARD_WIDTH, REPORT_CARD_HEIGHT);

  // Accent glow
  const glow = ctx.createRadialGradient(
    REPORT_CARD_WIDTH * 0.88,
    80,
    20,
    REPORT_CARD_WIDTH * 0.88,
    80,
    360
  );
  glow.addColorStop(0, hexToRgba(accent, 0.32));
  glow.addColorStop(1, hexToRgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, REPORT_CARD_WIDTH, REPORT_CARD_HEIGHT);

  // Brand
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('SCOREFLOW COACH', pad, pad + 8);

  // Team name
  ctx.fillStyle = '#f4f5f7';
  ctx.font = '800 72px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(truncate(ctx, teamName, REPORT_CARD_WIDTH - pad * 2), pad, pad + 92);

  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 30px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(
    truncate(ctx, `${seasonName} · ${report.matchCount} matches`, REPORT_CARD_WIDTH - pad * 2),
    pad,
    pad + 140
  );

  // Record panel
  const panelY = pad + 180;
  const panelH = 220;
  roundRect(ctx, pad, panelY, REPORT_CARD_WIDTH - pad * 2, panelH, 28);
  ctx.fillStyle = 'rgba(5,6,9,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = hexToRgba(accent, 0.95);
  ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('RECORD', pad + 36, panelY + 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 110px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(`${report.wins}–${report.losses}`, pad + 36, panelY + 160);

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '650 28px system-ui, -apple-system, Segoe UI, sans-serif';
  const metaX = pad + 420;
  ctx.fillText(`Sets  ${report.setsFor}–${report.setsAgainst}`, metaX, panelY + 88);
  ctx.fillText(`Attack  ${formatPct(report.attackPct)}`, metaX, panelY + 132);
  ctx.fillText(`Ace rate  ${formatPct(report.servePct)}`, metaX, panelY + 176);

  // Metric chips
  const metrics: Array<[string, string]> = [
    ['Kills', String(report.totals.kills)],
    ['Aces', String(report.totals.aces)],
    ['Digs', String(report.totals.digs)],
    ['Blocks', String(report.totals.soloBlocks + report.totals.blockTouches)],
    ['Assists', String(report.totals.assists)],
    ['Errors', String(report.totals.attackErrors + report.totals.serveErrors)]
  ];
  const chipY = panelY + panelH + 36;
  const chipGap = 16;
  const chipW = (REPORT_CARD_WIDTH - pad * 2 - chipGap * 5) / 6;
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

  // Leaders
  let y = chipY + 150;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('LEADERS', pad, y);
  y += 28;

  const leaders: Array<[string, string, string]> = [
    ['Kills', report.leaders.kills?.name ?? '—', report.leaders.kills ? String(report.leaders.kills.kills) : ''],
    ['Aces', report.leaders.aces?.name ?? '—', report.leaders.aces ? String(report.leaders.aces.aces) : ''],
    ['Digs', report.leaders.digs?.name ?? '—', report.leaders.digs ? String(report.leaders.digs.digs) : ''],
    [
      'Blocks',
      report.leaders.blocks?.name ?? '—',
      report.leaders.blocks
        ? String(report.leaders.blocks.soloBlocks + report.leaders.blocks.blockTouches)
        : ''
    ]
  ];

  const leaderW = (REPORT_CARD_WIDTH - pad * 2 - 18) / 2;
  leaders.forEach(([label, name, value], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = pad + col * (leaderW + 18);
    const ly = y + row * 100;
    roundRect(ctx, x, ly, leaderW, 88, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.stroke();
    ctx.fillStyle = hexToRgba(accent, 0.95);
    ctx.font = '800 18px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 20, ly + 30);
    ctx.fillStyle = '#fff';
    ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(truncate(ctx, name, leaderW - 110), x + 20, ly + 66);
    if (value) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
      const tw = ctx.measureText(value).width;
      ctx.fillText(value, x + leaderW - 20 - tw, ly + 66);
    }
  });

  // Opponents
  y += 230;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('OPPONENTS', pad, y);
  y += 24;

  const topOpponents = opponents.slice(0, 3);
  if (topOpponents.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('No opponent matches yet', pad, y + 40);
  } else {
    topOpponents.forEach((row, index) => {
      const oy = y + index * 92;
      roundRect(ctx, pad, oy, REPORT_CARD_WIDTH - pad * 2, 80, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(truncate(ctx, row.opponent, 520), pad + 24, oy + 50);
      const h2h = `${row.wins}–${row.losses}`;
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
      const hw = ctx.measureText(h2h).width;
      ctx.fillText(h2h, REPORT_CARD_WIDTH - pad - 24 - hw, oy + 50);
    });
  }

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Local season snapshot · ScoreFlow Coach', pad, REPORT_CARD_HEIGHT - 40);

  return canvas;
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create image.');
  return blob;
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export type SaveReportCardResult = 'shared' | 'downloaded';

/** Prefer the native share sheet on mobile; fall back to downloading a PNG. */
export async function saveSeasonReportCard(input: SeasonReportCardInput): Promise<SaveReportCardResult> {
  const canvas = drawSeasonReportCard(input);
  const blob = await canvasToPngBlob(canvas);
  const filename = `${slugFilename(input.teamName)}-${slugFilename(input.seasonName)}-report.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        files: [file],
        title: `${input.teamName} season report`,
        text: `${input.teamName} · ${input.seasonName}`
      });
      return 'shared';
    } catch (error) {
      // User cancelled share — don't also download.
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
    }
  }

  downloadBlob(filename, blob);
  return 'downloaded';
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
