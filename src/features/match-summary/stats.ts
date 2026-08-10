import type { MatchEventRecord, MatchRecord, Player } from '../../types/workspace';

export const STAT_ACTIONS = [
  'Kill',
  'Attack error',
  'Ace',
  'Serve error',
  'Dig',
  'Block touch',
  'Solo block',
  'Assist',
  'Pass 0',
  'Pass 1',
  'Pass 2',
  'Pass 3'
] as const;

export type StatActionName = (typeof STAT_ACTIONS)[number];

export type PlayerMatchStats = {
  playerId: string;
  name: string;
  number: string;
  kills: number;
  attackErrors: number;
  aces: number;
  serveErrors: number;
  digs: number;
  blockTouches: number;
  soloBlocks: number;
  assists: number;
  pass0: number;
  pass1: number;
  pass2: number;
  pass3: number;
  totalTouches: number;
};

export type MatchTotals = {
  kills: number;
  attackErrors: number;
  aces: number;
  serveErrors: number;
  digs: number;
  blockTouches: number;
  soloBlocks: number;
  assists: number;
  timeouts: number;
  substitutions: number;
  liberoChanges: number;
  rotations: number;
  pointsHome: number;
  pointsAway: number;
};

export type PracticeFocus = {
  id: string;
  title: string;
  detail: string;
  tone: 'warn' | 'info' | 'good';
};

function emptyPlayerStats(playerId: string, name: string, number: string): PlayerMatchStats {
  return {
    playerId,
    name,
    number,
    kills: 0,
    attackErrors: 0,
    aces: 0,
    serveErrors: 0,
    digs: 0,
    blockTouches: 0,
    soloBlocks: 0,
    assists: 0,
    pass0: 0,
    pass1: 0,
    pass2: 0,
    pass3: 0,
    totalTouches: 0
  };
}

export { emptyPlayerStats };

function actionFromLabel(label: string): StatActionName | null {
  const parts = label.split('·');
  const action = (parts[parts.length - 1] ?? '').trim();
  return (STAT_ACTIONS as readonly string[]).includes(action) ? (action as StatActionName) : null;
}

function applyAction(stats: PlayerMatchStats, action: StatActionName): void {
  stats.totalTouches += 1;
  switch (action) {
    case 'Kill':
      stats.kills += 1;
      break;
    case 'Attack error':
      stats.attackErrors += 1;
      break;
    case 'Ace':
      stats.aces += 1;
      break;
    case 'Serve error':
      stats.serveErrors += 1;
      break;
    case 'Dig':
      stats.digs += 1;
      break;
    case 'Block touch':
      stats.blockTouches += 1;
      break;
    case 'Solo block':
      stats.soloBlocks += 1;
      break;
    case 'Assist':
      stats.assists += 1;
      break;
    case 'Pass 0':
      stats.pass0 += 1;
      break;
    case 'Pass 1':
      stats.pass1 += 1;
      break;
    case 'Pass 2':
      stats.pass2 += 1;
      break;
    case 'Pass 3':
      stats.pass3 += 1;
      break;
  }
}

export function buildPlayerStats(
  events: MatchEventRecord[],
  players: Player[],
  jerseyByPlayerId: Record<string, string>
): PlayerMatchStats[] {
  const byId = new Map<string, PlayerMatchStats>();

  for (const event of events) {
    if (event.kind !== 'stat') continue;
    const action = actionFromLabel(event.label);
    if (!action) continue;
    const playerId = event.playerId || `unknown-${event.label}`;
    let row = byId.get(playerId);
    if (!row) {
      const player = players.find((item) => item.id === playerId);
      const name = player
        ? `${player.preferredName || player.firstName} ${player.lastName}`
        : event.label.split('·')[0]?.replace(/^#\S+\s*/, '').trim() || 'Player';
      row = emptyPlayerStats(playerId, name, jerseyByPlayerId[playerId] || '—');
      byId.set(playerId, row);
    }
    applyAction(row, action);
  }

  return [...byId.values()].sort((a, b) => b.totalTouches - a.totalTouches || b.kills - a.kills);
}

export function buildMatchTotals(events: MatchEventRecord[], sets: MatchRecord['sets']): MatchTotals {
  const playerAgg = buildPlayerStats(events, [], {});
  const totals = playerAgg.reduce(
    (acc, row) => {
      acc.kills += row.kills;
      acc.attackErrors += row.attackErrors;
      acc.aces += row.aces;
      acc.serveErrors += row.serveErrors;
      acc.digs += row.digs;
      acc.blockTouches += row.blockTouches;
      acc.soloBlocks += row.soloBlocks;
      acc.assists += row.assists;
      return acc;
    },
    {
      kills: 0,
      attackErrors: 0,
      aces: 0,
      serveErrors: 0,
      digs: 0,
      blockTouches: 0,
      soloBlocks: 0,
      assists: 0,
      timeouts: 0,
      substitutions: 0,
      liberoChanges: 0,
      rotations: 0,
      pointsHome: 0,
      pointsAway: 0
    } satisfies MatchTotals
  );

  for (const event of events) {
    if (event.kind === 'timeout') totals.timeouts += 1;
    if (event.kind === 'sub') totals.substitutions += 1;
    if (event.kind === 'libero') totals.liberoChanges += 1;
    if (event.kind === 'rotation') totals.rotations += 1;
  }

  totals.pointsHome = sets.reduce((sum, set) => sum + set.homeScore, 0);
  totals.pointsAway = sets.reduce((sum, set) => sum + set.awayScore, 0);
  return totals;
}

export function buildPracticeFocus(totals: MatchTotals, playerStats: PlayerMatchStats[]): PracticeFocus[] {
  const focuses: PracticeFocus[] = [];
  const attacks = totals.kills + totals.attackErrors;
  if (attacks >= 4 && totals.attackErrors / attacks >= 0.35) {
    focuses.push({
      id: 'attack-errors',
      title: 'Attack efficiency',
      detail: `${totals.attackErrors} attack errors on ${attacks} swings — clean approaches and shot selection.`,
      tone: 'warn'
    });
  }
  const serves = totals.aces + totals.serveErrors;
  if (serves >= 3 && totals.serveErrors >= totals.aces) {
    focuses.push({
      id: 'serve-errors',
      title: 'Serve consistency',
      detail: `${totals.serveErrors} serve errors vs ${totals.aces} aces — start in and add pressure second.`,
      tone: 'warn'
    });
  }
  if (totals.digs + totals.blockTouches + totals.soloBlocks < Math.max(3, totals.kills)) {
    focuses.push({
      id: 'defense',
      title: 'Defensive contacts',
      detail: 'Digs and block touches lagged attack production — prioritize transition defense.',
      tone: 'info'
    });
  }
  const weakPasser = playerStats
    .map((row) => {
      const passes = row.pass0 + row.pass1 + row.pass2 + row.pass3;
      const weak = row.pass0 + row.pass1;
      return { row, passes, weak };
    })
    .filter((item) => item.passes >= 3 && item.weak / item.passes >= 0.5)
    .sort((a, b) => b.weak - a.weak)[0];
  if (weakPasser) {
    focuses.push({
      id: 'pass-rating',
      title: 'Serve receive',
      detail: `${weakPasser.row.name} had ${weakPasser.weak} low passes (0–1) of ${weakPasser.passes} — platform work.`,
      tone: 'warn'
    });
  }
  if (focuses.length === 0) {
    focuses.push({
      id: 'maintain',
      title: 'Carry the winning habits',
      detail: 'No sharp red flags from tracked stats — reinforce serve receive and first-ball side-out.',
      tone: 'good'
    });
  }
  return focuses.slice(0, 4);
}

export function setScoreline(match: MatchRecord): { home: number; away: number } {
  return {
    home: match.sets.filter((set) => set.winner === 'home').length,
    away: match.sets.filter((set) => set.winner === 'away').length
  };
}
