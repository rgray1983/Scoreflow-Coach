import { formatDate, formatTime, todayValue } from '../../lib/dateFormat';
import { formatPct } from '../reports';
import { buildSeasonReport, filterSeasonMatches } from '../reports';
import type {
  MatchRecord,
  Player,
  RosterMembership,
  ScheduleEvent,
  Team,
  TeamPortalSettings
} from '../../types/workspace';
import { hydratePortalSettings } from './settings';

export type PortalPlayerCard = {
  playerId: string;
  name: string;
  number: string;
  position: string;
  captain: boolean;
  libero: boolean;
  kills: number;
  aces: number;
  digs: number;
  blocks: number;
  assists: number;
  attackPct: string;
};

export type PortalResult = {
  matchId: string;
  opponent: string;
  date: string;
  homeSets: number;
  awaySets: number;
  winner: MatchRecord['winner'];
  locationType: MatchRecord['locationType'];
};

export type PortalScheduleItem = {
  id: string;
  title: string;
  type: ScheduleEvent['type'];
  date: string;
  startTime: string;
  venue: string;
  opponent: string;
  locationType: ScheduleEvent['locationType'];
};

export type PortalView = {
  teamName: string;
  abbreviation: string;
  seasonName: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string;
  intro: string;
  settings: TeamPortalSettings;
  record: { wins: number; losses: number; setsFor: number; setsAgainst: number } | null;
  schedule: PortalScheduleItem[];
  results: PortalResult[];
  players: PortalPlayerCard[];
  hiddenPlayerCount: number;
};

export function buildPortalView(input: {
  team: Team;
  seasonId: string;
  seasonName: string;
  players: Player[];
  rosterMemberships: RosterMembership[];
  scheduleEvents: ScheduleEvent[];
  matches: MatchRecord[];
}): PortalView {
  const settings = hydratePortalSettings(input.team.portalSettings);
  const roster = input.rosterMemberships.filter(
    (item) => item.teamId === input.team.id && item.seasonId === input.seasonId
  );
  const visibleRoster = roster.filter((item) => item.portalVisible !== false);
  const hiddenPlayerCount = Math.max(0, roster.length - visibleRoster.length);

  const jerseyByPlayerId: Record<string, string> = {};
  for (const membership of roster) {
    jerseyByPlayerId[membership.playerId] = membership.jerseyNumber || '—';
  }

  const seasonMatches = filterSeasonMatches(input.matches, input.team.id, input.seasonId);
  const report = buildSeasonReport(seasonMatches, input.players, jerseyByPlayerId, input.scheduleEvents);

  const today = todayValue();
  const schedule: PortalScheduleItem[] = settings.shareSchedule
    ? input.scheduleEvents
        .filter(
          (event) =>
            event.teamId === input.team.id &&
            event.seasonId === input.seasonId &&
            event.status !== 'cancelled' &&
            event.date >= today
        )
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
        .slice(0, 8)
        .map((event) => ({
          id: event.id,
          title: event.title,
          type: event.type,
          date: event.date,
          startTime: event.startTime,
          venue: event.venue,
          opponent: event.opponent,
          locationType: event.locationType
        }))
    : [];

  const results: PortalResult[] = settings.shareResults
    ? report.matches.slice(0, 8).map((match) => ({
        matchId: match.matchId,
        opponent: match.opponent,
        date: match.date,
        homeSets: match.homeSets,
        awaySets: match.awaySets,
        winner: match.winner,
        locationType: match.locationType
      }))
    : [];

  const players: PortalPlayerCard[] = settings.shareStats
    ? visibleRoster
        .map((membership) => {
          const player = input.players.find((item) => item.id === membership.playerId);
          if (!player || player.archived) return null;
          const stats = report.players.find((item) => item.playerId === membership.playerId);
          const name = `${player.preferredName || player.firstName} ${player.lastName}`.trim();
          return {
            playerId: player.id,
            name,
            number: membership.jerseyNumber || '—',
            position: membership.position || player.primaryPosition || '',
            captain: membership.captain,
            libero: membership.libero,
            kills: stats?.kills ?? 0,
            aces: stats?.aces ?? 0,
            digs: stats?.digs ?? 0,
            blocks: stats ? stats.soloBlocks + stats.blockTouches : 0,
            assists: stats?.assists ?? 0,
            attackPct: formatPct(stats?.attackPct ?? null)
          } satisfies PortalPlayerCard;
        })
        .filter((item): item is PortalPlayerCard => Boolean(item))
        .sort((a, b) => Number(a.number) - Number(b.number) || a.name.localeCompare(b.name))
    : [];

  return {
    teamName: input.team.name,
    abbreviation: input.team.abbreviation,
    seasonName: input.seasonName,
    primaryColor: input.team.primaryColor,
    secondaryColor: input.team.secondaryColor,
    logoUrl: input.team.logoUrl,
    intro: settings.intro,
    settings,
    record: settings.shareRecord
      ? {
          wins: report.wins,
          losses: report.losses,
          setsFor: report.setsFor,
          setsAgainst: report.setsAgainst
        }
      : null,
    schedule,
    results,
    players,
    hiddenPlayerCount
  };
}

export function buildPortalBrief(view: PortalView): string {
  const lines = [
    `${view.teamName} · Parent / player portal pack`,
    view.seasonName,
    view.intro || 'Coach-approved season snapshot. Private notes stay with the coaching staff.'
  ];

  if (view.record) {
    lines.push(`Record ${view.record.wins}–${view.record.losses} · Sets ${view.record.setsFor}–${view.record.setsAgainst}`);
  }

  if (view.results.length) {
    lines.push('Recent results:');
    for (const result of view.results.slice(0, 6)) {
      const outcome = result.winner === 'home' ? 'W' : result.winner === 'away' ? 'L' : '—';
      lines.push(
        `  ${outcome} ${result.homeSets}–${result.awaySets} vs ${result.opponent}${result.date ? ` · ${formatDate(result.date)}` : ''}`
      );
    }
  }

  if (view.schedule.length) {
    lines.push('Upcoming:');
    for (const event of view.schedule.slice(0, 6)) {
      lines.push(
        `  ${event.date ? formatDate(event.date) : 'TBD'}${event.startTime ? ` ${formatTime(event.startTime)}` : ''} · ${event.title}${event.venue ? ` · ${event.venue}` : ''}`
      );
    }
  }

  if (view.players.length) {
    lines.push('Roster (portal-visible):');
    for (const player of view.players.slice(0, 16)) {
      lines.push(
        `  #${player.number} ${player.name}${player.position ? ` · ${player.position}` : ''}${
          player.kills || player.aces || player.digs ? ` · ${player.kills}K ${player.aces}A ${player.digs}D` : ''
        }`
      );
    }
  }

  if (view.hiddenPlayerCount > 0) {
    lines.push(`${view.hiddenPlayerCount} roster player(s) hidden from portal by coach privacy.`);
  }

  lines.push('— ScoreFlow Coach (coach preview · hosted parent login later)');
  return lines.join('\n');
}
