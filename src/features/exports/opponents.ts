import type { SeasonMatchRow, SeasonReport } from '../reports';
import { toCsv } from './download';

export type OpponentComparison = {
  opponent: string;
  matches: number;
  wins: number;
  losses: number;
  unfinished: number;
  setsFor: number;
  setsAgainst: number;
  kills: number;
  attackErrors: number;
  aces: number;
  serveErrors: number;
  digs: number;
  blocks: number;
  lastDate: string;
  recent: SeasonMatchRow[];
};

export function buildOpponentComparisons(report: SeasonReport): OpponentComparison[] {
  const byOpponent = new Map<string, OpponentComparison>();

  for (const match of report.matches) {
    const key = match.opponent.trim() || 'Opponent';
    let row = byOpponent.get(key);
    if (!row) {
      row = {
        opponent: key,
        matches: 0,
        wins: 0,
        losses: 0,
        unfinished: 0,
        setsFor: 0,
        setsAgainst: 0,
        kills: 0,
        attackErrors: 0,
        aces: 0,
        serveErrors: 0,
        digs: 0,
        blocks: 0,
        lastDate: '',
        recent: []
      };
      byOpponent.set(key, row);
    }

    row.matches += 1;
    row.setsFor += match.homeSets;
    row.setsAgainst += match.awaySets;
    row.kills += match.kills;
    row.attackErrors += match.attackErrors;
    row.aces += match.aces;
    row.serveErrors += match.serveErrors;
    row.digs += match.digs;
    row.blocks += match.blocks;
    row.recent.push(match);
    if (!row.lastDate || match.date > row.lastDate) row.lastDate = match.date;

    if (match.winner === 'home') row.wins += 1;
    else if (match.winner === 'away') row.losses += 1;
    else row.unfinished += 1;
  }

  return [...byOpponent.values()]
    .map((row) => ({
      ...row,
      recent: [...row.recent].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
    }))
    .sort((a, b) => b.matches - a.matches || a.opponent.localeCompare(b.opponent));
}

export function buildOpponentsCsv(rows: OpponentComparison[]): string {
  return toCsv([
    ['Opponent', 'Matches', 'Wins', 'Losses', 'Sets for', 'Sets against', 'Kills', 'Attack err', 'Aces', 'Serve err', 'Digs', 'Blocks', 'Last date'],
    ...rows.map((row) => [
      row.opponent,
      row.matches,
      row.wins,
      row.losses,
      row.setsFor,
      row.setsAgainst,
      row.kills,
      row.attackErrors,
      row.aces,
      row.serveErrors,
      row.digs,
      row.blocks,
      row.lastDate
    ])
  ]);
}
