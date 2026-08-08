import { LIVE_MATCH_STORAGE_KEY, LIVE_MATCH_STORAGE_KEY_LEGACY } from '../features/live-match/types';

export type LiveMatchSnapshot = {
  started: boolean;
  homeScore: number;
  awayScore: number;
  set: number;
  homeSets: number;
  awaySets: number;
  opponent: string;
  eventsCount: number;
  matchId: string;
  completed: boolean;
};

export function readLiveMatchSnapshot(): LiveMatchSnapshot | null {
  try {
    const raw = localStorage.getItem(LIVE_MATCH_STORAGE_KEY) ?? localStorage.getItem(LIVE_MATCH_STORAGE_KEY_LEGACY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveMatchSnapshot> & { events?: unknown[] };
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.started !== true) return null;
    if (parsed.completed === true) return null;
    return {
      started: true,
      homeScore: Number(parsed.homeScore) || 0,
      awayScore: Number(parsed.awayScore) || 0,
      set: Number(parsed.set) || 1,
      homeSets: Number(parsed.homeSets) || 0,
      awaySets: Number(parsed.awaySets) || 0,
      opponent: typeof parsed.opponent === 'string' && parsed.opponent ? parsed.opponent : 'Opponent',
      eventsCount: Array.isArray(parsed.events) ? parsed.events.length : 0,
      matchId: typeof parsed.matchId === 'string' ? parsed.matchId : '',
      completed: false
    };
  } catch {
    return null;
  }
}
