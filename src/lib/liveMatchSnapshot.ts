export type LiveMatchSnapshot = {
  started: boolean;
  homeScore: number;
  awayScore: number;
  set: number;
  homeSets: number;
  awaySets: number;
  opponent: string;
  eventsCount: number;
};

const STORAGE_KEY = 'scoreflow-live-match-v3';

export function readLiveMatchSnapshot(): LiveMatchSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveMatchSnapshot> & { events?: unknown[] };
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.started !== true) return null;
    return {
      started: true,
      homeScore: Number(parsed.homeScore) || 0,
      awayScore: Number(parsed.awayScore) || 0,
      set: Number(parsed.set) || 1,
      homeSets: Number(parsed.homeSets) || 0,
      awaySets: Number(parsed.awaySets) || 0,
      opponent: typeof parsed.opponent === 'string' && parsed.opponent ? parsed.opponent : 'Opponent',
      eventsCount: Array.isArray(parsed.events) ? parsed.events.length : 0
    };
  } catch {
    return null;
  }
}
