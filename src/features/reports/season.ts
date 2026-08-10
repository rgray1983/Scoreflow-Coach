import {
  buildMatchTotals,
  buildPlayerStats,
  setScoreline,
  type MatchTotals,
  type PlayerMatchStats
} from '../match-summary';
import type { MatchRecord, Player, ScheduleEvent } from '../../types/workspace';

export type SeasonMatchRow = {
  matchId: string;
  opponent: string;
  date: string;
  locationType: MatchRecord['locationType'];
  homeSets: number;
  awaySets: number;
  winner: MatchRecord['winner'];
  eventCount: number;
  kills: number;
  attackErrors: number;
  aces: number;
  serveErrors: number;
  digs: number;
  blocks: number;
};

export type SeasonPlayerRow = PlayerMatchStats & {
  matchesPlayed: number;
  attackPct: number | null;
  servePct: number | null;
  passAverage: number | null;
};

export type SeasonReport = {
  matchCount: number;
  wins: number;
  losses: number;
  unfinished: number;
  setsFor: number;
  setsAgainst: number;
  totals: MatchTotals;
  attackPct: number | null;
  servePct: number | null;
  matches: SeasonMatchRow[];
  players: SeasonPlayerRow[];
  leaders: {
    kills: SeasonPlayerRow | null;
    aces: SeasonPlayerRow | null;
    digs: SeasonPlayerRow | null;
    blocks: SeasonPlayerRow | null;
    assists: SeasonPlayerRow | null;
  };
};

function ratio(part: number, whole: number): number | null {
  if (whole <= 0) return null;
  return part / whole;
}

function passAverage(row: PlayerMatchStats): number | null {
  const passes = row.pass0 + row.pass1 + row.pass2 + row.pass3;
  if (passes <= 0) return null;
  return (row.pass1 * 1 + row.pass2 * 2 + row.pass3 * 3) / passes;
}

function emptyTotals(): MatchTotals {
  return {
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
  };
}

function addTotals(target: MatchTotals, source: MatchTotals): void {
  target.kills += source.kills;
  target.attackErrors += source.attackErrors;
  target.aces += source.aces;
  target.serveErrors += source.serveErrors;
  target.digs += source.digs;
  target.blockTouches += source.blockTouches;
  target.soloBlocks += source.soloBlocks;
  target.assists += source.assists;
  target.timeouts += source.timeouts;
  target.substitutions += source.substitutions;
  target.liberoChanges += source.liberoChanges;
  target.rotations += source.rotations;
  target.pointsHome += source.pointsHome;
  target.pointsAway += source.pointsAway;
}

function enrichPlayer(row: PlayerMatchStats, matchesPlayed: number): SeasonPlayerRow {
  const attacks = row.kills + row.attackErrors;
  const serves = row.aces + row.serveErrors;
  return {
    ...row,
    matchesPlayed,
    attackPct: ratio(row.kills, attacks),
    servePct: ratio(row.aces, serves),
    passAverage: passAverage(row)
  };
}

function pickLeader(players: SeasonPlayerRow[], key: keyof Pick<SeasonPlayerRow, 'kills' | 'aces' | 'digs' | 'assists'>): SeasonPlayerRow | null {
  const sorted = [...players].sort((a, b) => Number(b[key]) - Number(a[key]) || b.totalTouches - a.totalTouches);
  const top = sorted[0];
  return top && Number(top[key]) > 0 ? top : null;
}

function pickBlockLeader(players: SeasonPlayerRow[]): SeasonPlayerRow | null {
  const sorted = [...players].sort(
    (a, b) => b.soloBlocks + b.blockTouches - (a.soloBlocks + a.blockTouches) || b.totalTouches - a.totalTouches
  );
  const top = sorted[0];
  return top && top.soloBlocks + top.blockTouches > 0 ? top : null;
}

export function filterSeasonMatches(
  matches: MatchRecord[],
  teamId: string | undefined,
  seasonId: string | undefined
): MatchRecord[] {
  if (!teamId || !seasonId) return [];
  return matches
    .filter((match) => match.teamId === teamId && match.seasonId === seasonId && match.status === 'completed')
    .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt));
}

export function buildSeasonReport(
  matches: MatchRecord[],
  players: Player[],
  jerseyByPlayerId: Record<string, string>,
  scheduleEvents: ScheduleEvent[]
): SeasonReport {
  const totals = emptyTotals();
  const matchRows: SeasonMatchRow[] = [];
  const playerAgg = new Map<string, PlayerMatchStats>();
  const matchesPlayed = new Map<string, number>();

  let wins = 0;
  let losses = 0;
  let unfinished = 0;
  let setsFor = 0;
  let setsAgainst = 0;

  for (const match of matches) {
    const score = setScoreline(match);
    const matchTotals = buildMatchTotals(match.events ?? [], match.sets ?? []);
    addTotals(totals, matchTotals);
    setsFor += score.home;
    setsAgainst += score.away;

    if (match.winner === 'home') wins += 1;
    else if (match.winner === 'away') losses += 1;
    else unfinished += 1;

    const scheduled = scheduleEvents.find((event) => event.id === match.scheduleEventId);
    matchRows.push({
      matchId: match.id,
      opponent: match.opponent || 'Opponent',
      date: scheduled?.date || match.completedAt.slice(0, 10) || match.updatedAt.slice(0, 10),
      locationType: match.locationType,
      homeSets: score.home,
      awaySets: score.away,
      winner: match.winner,
      eventCount: match.events?.length ?? 0,
      kills: matchTotals.kills,
      attackErrors: matchTotals.attackErrors,
      aces: matchTotals.aces,
      serveErrors: matchTotals.serveErrors,
      digs: matchTotals.digs,
      blocks: matchTotals.soloBlocks + matchTotals.blockTouches
    });

    const seen = new Set<string>();
    for (const row of buildPlayerStats(match.events ?? [], players, jerseyByPlayerId)) {
      seen.add(row.playerId);
      const existing = playerAgg.get(row.playerId);
      if (!existing) {
        playerAgg.set(row.playerId, { ...row });
      } else {
        existing.kills += row.kills;
        existing.attackErrors += row.attackErrors;
        existing.aces += row.aces;
        existing.serveErrors += row.serveErrors;
        existing.digs += row.digs;
        existing.blockTouches += row.blockTouches;
        existing.soloBlocks += row.soloBlocks;
        existing.assists += row.assists;
        existing.pass0 += row.pass0;
        existing.pass1 += row.pass1;
        existing.pass2 += row.pass2;
        existing.pass3 += row.pass3;
        existing.totalTouches += row.totalTouches;
      }
    }
    for (const playerId of seen) {
      matchesPlayed.set(playerId, (matchesPlayed.get(playerId) ?? 0) + 1);
    }
  }

  const seasonPlayers = [...playerAgg.values()]
    .map((row) => enrichPlayer(row, matchesPlayed.get(row.playerId) ?? 0))
    .sort((a, b) => b.totalTouches - a.totalTouches || b.kills - a.kills);

  const attacks = totals.kills + totals.attackErrors;
  const serves = totals.aces + totals.serveErrors;

  return {
    matchCount: matches.length,
    wins,
    losses,
    unfinished,
    setsFor,
    setsAgainst,
    totals,
    attackPct: ratio(totals.kills, attacks),
    servePct: ratio(totals.aces, serves),
    matches: matchRows,
    players: seasonPlayers,
    leaders: {
      kills: pickLeader(seasonPlayers, 'kills'),
      aces: pickLeader(seasonPlayers, 'aces'),
      digs: pickLeader(seasonPlayers, 'digs'),
      blocks: pickBlockLeader(seasonPlayers),
      assists: pickLeader(seasonPlayers, 'assists')
    }
  };
}

export function formatPct(value: number | null): string {
  if (value === null) return '—';
  return `${Math.round(value * 100)}%`;
}

export function formatPassAvg(value: number | null): string {
  if (value === null) return '—';
  return value.toFixed(2);
}
