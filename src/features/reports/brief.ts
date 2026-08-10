import { formatDate } from '../../lib/dateFormat';
import type { SeasonReport } from './season';
import { formatPassAvg, formatPct } from './season';

export function buildSeasonBrief(input: {
  teamName: string;
  seasonName: string;
  report: SeasonReport;
}): string {
  const { teamName, seasonName, report } = input;
  const record = `${report.wins}-${report.losses}${report.unfinished ? ` (${report.unfinished} open)` : ''}`;
  const lines = [
    `${teamName} · ${seasonName}`,
    `Record ${record} · Sets ${report.setsFor}–${report.setsAgainst} · ${report.matchCount} matches`,
    `Team: ${report.totals.kills} kills · ${report.totals.attackErrors} attack err · attack ${formatPct(report.attackPct)}`,
    `Serve: ${report.totals.aces} aces · ${report.totals.serveErrors} err · ace rate ${formatPct(report.servePct)}`,
    `Defense: ${report.totals.digs} digs · ${report.totals.soloBlocks + report.totals.blockTouches} blocks · ${report.totals.assists} assists`
  ];

  const leaders = [
    report.leaders.kills && `Kills — ${report.leaders.kills.name} (${report.leaders.kills.kills})`,
    report.leaders.aces && `Aces — ${report.leaders.aces.name} (${report.leaders.aces.aces})`,
    report.leaders.digs && `Digs — ${report.leaders.digs.name} (${report.leaders.digs.digs})`,
    report.leaders.blocks &&
      `Blocks — ${report.leaders.blocks.name} (${report.leaders.blocks.soloBlocks + report.leaders.blocks.blockTouches})`,
    report.leaders.assists && `Assists — ${report.leaders.assists.name} (${report.leaders.assists.assists})`
  ].filter(Boolean);

  if (leaders.length) {
    lines.push('Leaders:');
    for (const line of leaders) lines.push(`  ${line}`);
  }

  if (report.matches.length) {
    lines.push('Results:');
    for (const match of report.matches.slice(0, 12)) {
      const outcome =
        match.winner === 'home' ? 'W' : match.winner === 'away' ? 'L' : '—';
      lines.push(
        `  ${outcome} ${match.homeSets}–${match.awaySets} vs ${match.opponent}${match.date ? ` · ${formatDate(match.date)}` : ''}`
      );
    }
  }

  const topPassers = report.players
    .filter((player) => player.passAverage !== null && player.pass0 + player.pass1 + player.pass2 + player.pass3 >= 3)
    .sort((a, b) => (b.passAverage ?? 0) - (a.passAverage ?? 0))
    .slice(0, 3);
  if (topPassers.length) {
    lines.push(
      `Pass avg: ${topPassers.map((player) => `${player.name} ${formatPassAvg(player.passAverage)}`).join(' · ')}`
    );
  }

  lines.push('— ScoreFlow Coach');
  return lines.join('\n');
}
