import { formatPassAvg, formatPct, type SeasonReport } from '../reports';
import { downloadCsv, slugFilename, toCsv } from './download';

export function buildSeasonMatchesCsv(report: SeasonReport): string {
  return toCsv([
    ['Date', 'Opponent', 'Location', 'Home sets', 'Away sets', 'Result', 'Events', 'Kills', 'Attack err', 'Aces', 'Serve err', 'Digs', 'Blocks'],
    ...report.matches.map((match) => [
      match.date,
      match.opponent,
      match.locationType,
      match.homeSets,
      match.awaySets,
      match.winner === 'home' ? 'W' : match.winner === 'away' ? 'L' : '',
      match.eventCount,
      match.kills,
      match.attackErrors,
      match.aces,
      match.serveErrors,
      match.digs,
      match.blocks
    ])
  ]);
}

export function buildSeasonPlayersCsv(report: SeasonReport): string {
  return toCsv([
    ['#', 'Player', 'MP', 'K', 'AE', 'Att%', 'Ace', 'SE', 'Dig', 'Blk', 'Ast', 'Pass avg'],
    ...report.players.map((player) => [
      player.number,
      player.name,
      player.matchesPlayed,
      player.kills,
      player.attackErrors,
      formatPct(player.attackPct),
      player.aces,
      player.serveErrors,
      player.digs,
      player.soloBlocks + player.blockTouches,
      player.assists,
      formatPassAvg(player.passAverage)
    ])
  ]);
}

export function buildSeasonTotalsCsv(input: {
  teamName: string;
  seasonName: string;
  report: SeasonReport;
}): string {
  const { teamName, seasonName, report } = input;
  return toCsv([
    ['Team', 'Season', 'Matches', 'Wins', 'Losses', 'Sets for', 'Sets against', 'Kills', 'Attack err', 'Att%', 'Aces', 'Serve err', 'Ace%', 'Digs', 'Blocks', 'Assists', 'Points for', 'Points against'],
    [
      teamName,
      seasonName,
      report.matchCount,
      report.wins,
      report.losses,
      report.setsFor,
      report.setsAgainst,
      report.totals.kills,
      report.totals.attackErrors,
      formatPct(report.attackPct),
      report.totals.aces,
      report.totals.serveErrors,
      formatPct(report.servePct),
      report.totals.digs,
      report.totals.soloBlocks + report.totals.blockTouches,
      report.totals.assists,
      report.totals.pointsHome,
      report.totals.pointsAway
    ]
  ]);
}

export function downloadSeasonExportPack(input: {
  teamName: string;
  seasonName: string;
  report: SeasonReport;
}): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const base = `${slugFilename(input.teamName)}-${slugFilename(input.seasonName)}-${stamp}`;
  downloadCsv(`${base}-totals.csv`, buildSeasonTotalsCsv(input));
  downloadCsv(`${base}-matches.csv`, buildSeasonMatchesCsv(input.report));
  downloadCsv(`${base}-players.csv`, buildSeasonPlayersCsv(input.report));
}
