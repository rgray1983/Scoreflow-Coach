import {
  buildMatchTotals,
  buildPlayerStats,
  buildPracticeFocus,
  type PracticeFocus
} from '../match-summary';
import type { MatchRecord, Player } from '../../types/workspace';
import { drillsForFocusIds } from './drills';
import type { PracticeBlockInput } from './types';

export type MatchPracticeSuggestions = {
  matchId: string;
  opponent: string;
  focuses: PracticeFocus[];
  focusLine: string;
  drills: PracticeBlockInput[];
};

export function buildMatchPracticeSuggestions(
  match: MatchRecord,
  players: Player[],
  jerseyByPlayerId: Record<string, string>,
  preferredFocusId?: string
): MatchPracticeSuggestions {
  const playerStats = buildPlayerStats(match.events ?? [], players, jerseyByPlayerId);
  const totals = buildMatchTotals(match.events ?? [], match.sets ?? []);
  const focuses = buildPracticeFocus(totals, playerStats);
  const ordered = preferredFocusId
    ? [...focuses].sort((a, b) => Number(b.id === preferredFocusId) - Number(a.id === preferredFocusId))
    : focuses;
  const focusIds = preferredFocusId && ordered.some((item) => item.id === preferredFocusId)
    ? [preferredFocusId, ...ordered.filter((item) => item.id !== preferredFocusId).map((item) => item.id)]
    : ordered.map((item) => item.id);
  const primary = ordered.filter((item) => item.id !== 'maintain');
  const focusLine =
    primary.map((item) => item.title).join(' · ') ||
    ordered[0]?.title ||
    'Match follow-up';

  return {
    matchId: match.id,
    opponent: match.opponent || 'Opponent',
    focuses: ordered,
    focusLine: `From vs ${match.opponent || 'Opponent'}: ${focusLine}`,
    drills: drillsForFocusIds(focusIds.slice(0, preferredFocusId ? 1 : 3))
  };
}

export function practiceHandoffPath(matchId: string, focusId?: string): string {
  const params = new URLSearchParams({ fromMatch: matchId });
  if (focusId) params.set('focus', focusId);
  return `/practice?${params.toString()}`;
}
