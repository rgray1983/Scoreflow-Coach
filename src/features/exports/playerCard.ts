import {
  canvasToPngBlob,
  downloadBlob,
  type SaveReportCardResult
} from './reportCard';
import { slugFilename } from './download';

export const PLAYER_CARD_WIDTH = 1080;
export const PLAYER_CARD_HEIGHT = 1480;

export type PlayerCardStats = {
  kills: number;
  aces: number;
  digs: number;
  blocks: number;
  assists: number;
  attackPct: string;
  matchesPlayed: number;
};

export type PlayerCardInput = {
  teamName: string;
  seasonName: string;
  accent: string;
  secondaryAccent: string;
  abbreviation: string;
  playerName: string;
  number: string;
  position: string;
  graduationYear: string;
  height: string;
  dominantHand: string;
  captain: boolean;
  libero: boolean;
  starter: boolean;
  statusLabel: string;
  photo?: HTMLImageElement | null;
  stats: PlayerCardStats;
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
  ctx.arcTo(x + w, y + h, x, y, radius);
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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function loadPlayerPhoto(url: string): Promise<HTMLImageElement | null> {
  const trimmed = url.trim();
  if (!trimmed) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = trimmed;
  });
}

export function drawPlayerCard(input: PlayerCardInput, target?: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = target ?? document.createElement('canvas');
  canvas.width = PLAYER_CARD_WIDTH;
  canvas.height = PLAYER_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const {
    teamName,
    seasonName,
    accent,
    secondaryAccent,
    abbreviation,
    playerName,
    number,
    position,
    graduationYear,
    height,
    dominantHand,
    captain,
    libero,
    starter,
    statusLabel,
    photo,
    stats
  } = input;
  const pad = 56;

  const bg = ctx.createLinearGradient(0, 0, PLAYER_CARD_WIDTH, PLAYER_CARD_HEIGHT);
  bg.addColorStop(0, '#1b1f28');
  bg.addColorStop(0.45, '#12151c');
  bg.addColorStop(1, '#0b0d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PLAYER_CARD_WIDTH, PLAYER_CARD_HEIGHT);

  const glow = ctx.createRadialGradient(
    PLAYER_CARD_WIDTH * 0.82,
    120,
    10,
    PLAYER_CARD_WIDTH * 0.82,
    120,
    420
  );
  glow.addColorStop(0, hexToRgba(accent, 0.38));
  glow.addColorStop(1, hexToRgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PLAYER_CARD_WIDTH, PLAYER_CARD_HEIGHT);

  const sideGlow = ctx.createRadialGradient(40, PLAYER_CARD_HEIGHT * 0.7, 10, 40, PLAYER_CARD_HEIGHT * 0.7, 320);
  sideGlow.addColorStop(0, hexToRgba(secondaryAccent || accent, 0.16));
  sideGlow.addColorStop(1, hexToRgba(secondaryAccent || accent, 0));
  ctx.fillStyle = sideGlow;
  ctx.fillRect(0, 0, PLAYER_CARD_WIDTH, PLAYER_CARD_HEIGHT);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('SCOREFLOW COACH', pad, pad + 4);

  ctx.fillStyle = hexToRgba(accent, 0.95);
  ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('PLAYER CARD', pad, pad + 48);

  ctx.fillStyle = '#f4f5f7';
  ctx.font = '800 42px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(truncate(ctx, teamName, PLAYER_CARD_WIDTH - pad * 2 - 160), pad, pad + 108);

  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(truncate(ctx, seasonName, PLAYER_CARD_WIDTH - pad * 2 - 160), pad, pad + 148);

  // Team badge
  roundRect(ctx, PLAYER_CARD_WIDTH - pad - 120, pad + 18, 120, 120, 24);
  ctx.fillStyle = hexToRgba(accent, 0.22);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accent, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '900 42px system-ui, -apple-system, Segoe UI, sans-serif';
  const abbr = (abbreviation || 'SF').slice(0, 4).toUpperCase();
  const aw = ctx.measureText(abbr).width;
  ctx.fillText(abbr, PLAYER_CARD_WIDTH - pad - 60 - aw / 2, pad + 92);

  // Portrait / monogram
  const portraitX = pad;
  const portraitY = pad + 190;
  const portraitW = PLAYER_CARD_WIDTH - pad * 2;
  const portraitH = 520;
  roundRect(ctx, portraitX, portraitY, portraitW, portraitH, 28);
  ctx.save();
  ctx.clip();
  if (photo && photo.width > 0) {
    const scale = Math.max(portraitW / photo.width, portraitH / photo.height);
    const dw = photo.width * scale;
    const dh = photo.height * scale;
    const dx = portraitX + (portraitW - dw) / 2;
    const dy = portraitY + (portraitH - dh) / 2;
    ctx.drawImage(photo, dx, dy, dw, dh);
    const veil = ctx.createLinearGradient(0, portraitY + portraitH * 0.45, 0, portraitY + portraitH);
    veil.addColorStop(0, 'rgba(8,10,14,0)');
    veil.addColorStop(1, 'rgba(8,10,14,0.72)');
    ctx.fillStyle = veil;
    ctx.fillRect(portraitX, portraitY, portraitW, portraitH);
  } else {
    const fill = ctx.createLinearGradient(portraitX, portraitY, portraitX + portraitW, portraitY + portraitH);
    fill.addColorStop(0, hexToRgba(accent, 0.28));
    fill.addColorStop(1, 'rgba(8,10,14,0.9)');
    ctx.fillStyle = fill;
    ctx.fillRect(portraitX, portraitY, portraitW, portraitH);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '900 180px system-ui, -apple-system, Segoe UI, sans-serif';
    const mono = initials(playerName);
    const mw = ctx.measureText(mono).width;
    ctx.fillText(mono, portraitX + (portraitW - mw) / 2, portraitY + portraitH * 0.62);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  roundRect(ctx, portraitX, portraitY, portraitW, portraitH, 28);
  ctx.stroke();

  // Jersey watermark
  ctx.fillStyle = hexToRgba(accent, 0.18);
  ctx.font = '900 260px system-ui, -apple-system, Segoe UI, sans-serif';
  const jersey = `#${number || '—'}`;
  ctx.fillText(jersey, pad + 18, portraitY + portraitH - 28);

  // Identity
  let y = portraitY + portraitH + 70;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(truncate(ctx, playerName, PLAYER_CARD_WIDTH - pad * 2), pad, y);

  y += 42;
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 28px system-ui, -apple-system, Segoe UI, sans-serif';
  const meta = [
    position || 'Position TBD',
    graduationYear ? `Class of ${graduationYear}` : '',
    height || '',
    dominantHand ? `${dominantHand[0].toUpperCase()}${dominantHand.slice(1)} hand` : ''
  ]
    .filter(Boolean)
    .join(' · ');
  ctx.fillText(truncate(ctx, meta, PLAYER_CARD_WIDTH - pad * 2), pad, y);

  // Role chips
  y += 36;
  const roles: string[] = [];
  if (captain) roles.push('Captain');
  if (libero) roles.push('Libero');
  if (starter) roles.push('Starter');
  if (statusLabel) roles.push(statusLabel);
  let chipX = pad;
  roles.slice(0, 4).forEach((label, index) => {
    ctx.font = '700 20px system-ui, -apple-system, Segoe UI, sans-serif';
    const tw = ctx.measureText(label).width + 28;
    roundRect(ctx, chipX, y, tw, 40, 12);
    ctx.fillStyle = index === 0 ? hexToRgba(accent, 0.35) : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, chipX + 14, y + 27);
    chipX += tw + 10;
  });

  // Season stats
  y += 78;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('SEASON', pad, y);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
  const matchesLabel = `${stats.matchesPlayed} match${stats.matchesPlayed === 1 ? '' : 'es'}`;
  const mw = ctx.measureText(matchesLabel).width;
  ctx.fillText(matchesLabel, PLAYER_CARD_WIDTH - pad - mw, y);

  y += 24;
  const metrics: Array<[string, string]> = [
    ['Kills', String(stats.kills)],
    ['Aces', String(stats.aces)],
    ['Digs', String(stats.digs)],
    ['Blocks', String(stats.blocks)],
    ['Assists', String(stats.assists)],
    ['Attack', stats.attackPct]
  ];
  const gap = 14;
  const chipW = (PLAYER_CARD_WIDTH - pad * 2 - gap * 2) / 3;
  const chipH = 110;
  metrics.forEach(([label, value], index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = pad + col * (chipW + gap);
    const cy = y + row * (chipH + gap);
    roundRect(ctx, x, cy, chipW, chipH, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '700 18px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 18, cy + 36);
    ctx.fillStyle = '#fff';
    ctx.font = '800 42px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(value, x + 18, cy + 84);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Player card · ScoreFlow Coach', pad, PLAYER_CARD_HEIGHT - 40);

  return canvas;
}

export async function savePlayerCard(input: PlayerCardInput): Promise<SaveReportCardResult> {
  const canvas = drawPlayerCard(input);
  const blob = await canvasToPngBlob(canvas);
  const filename = `${slugFilename(input.teamName)}-${slugFilename(`#${input.number}-${input.playerName}`)}-card.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        files: [file],
        title: `${input.playerName} · ${input.teamName}`,
        text: `#${input.number} ${input.playerName} · ${input.teamName} · ${input.seasonName}`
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
