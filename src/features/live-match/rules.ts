import type { MatchFormat, MatchSide } from '../../types/workspace';
import type { LiveMatchState } from './types';

export function setsToWin(format: MatchFormat): number {
  return format === 'best-of-5' ? 3 : 2;
}

export function isDecidingSet(state: Pick<LiveMatchState, 'format' | 'homeSets' | 'awaySets'>): boolean {
  const need = setsToWin(state.format) - 1;
  return state.homeSets === need && state.awaySets === need;
}

export function currentSetTarget(state: Pick<LiveMatchState, 'format' | 'homeSets' | 'awaySets' | 'regularSetTarget' | 'decidingSetTarget'>): number {
  return isDecidingSet(state) ? state.decidingSetTarget : state.regularSetTarget;
}

export function evaluateSetWinner(
  homeScore: number,
  awayScore: number,
  target: number,
  winByTwo: boolean
): MatchSide | '' {
  if (homeScore >= target && (!winByTwo || homeScore - awayScore >= 2)) return 'home';
  if (awayScore >= target && (!winByTwo || awayScore - homeScore >= 2)) return 'away';
  return '';
}

export function evaluateMatchWinner(
  homeSets: number,
  awaySets: number,
  format: MatchFormat
): MatchSide | '' {
  const need = setsToWin(format);
  if (homeSets >= need) return 'home';
  if (awaySets >= need) return 'away';
  return '';
}

export function nextSetFirstServe(initialServe: MatchSide, completedSetNumber: number): MatchSide {
  // Alternate first serve each set from the match's initial serve.
  return completedSetNumber % 2 === 1
    ? (initialServe === 'home' ? 'away' : 'home')
    : initialServe;
}
