import type { MatchFormat, MatchSide, MatchSetRecord, ScheduleLocationType } from '../../types/workspace';

export type LiveEventKind =
  | 'score'
  | 'stat'
  | 'rotation'
  | 'sub'
  | 'libero'
  | 'timeout'
  | 'system'
  | 'set'
  | 'match';

export type CourtPoint = { x: number; y: number };

export type LiveEvent = {
  id: string;
  kind: LiveEventKind;
  label: string;
  at: string;
  atIso: string;
  setNumber: number;
  homeScore: number;
  awayScore: number;
  playerId?: string;
  side?: MatchSide;
};

export type MatchPhase = 'playing' | 'set-complete' | 'match-complete';

export type LiveMatchState = {
  matchId: string;
  scheduleEventId: string;
  format: MatchFormat;
  regularSetTarget: number;
  decidingSetTarget: number;
  winByTwo: boolean;
  locationType: ScheduleLocationType;
  liberoPlayerId: string;
  homeScore: number;
  awayScore: number;
  set: number;
  homeSets: number;
  awaySets: number;
  sets: MatchSetRecord[];
  serving: MatchSide;
  rotation: number;
  courtIds: string[];
  benchIds: string[];
  positions: Record<string, CourtPoint>;
  selectedPlayerId: string;
  events: LiveEvent[];
  homeTimeouts: number;
  awayTimeouts: number;
  opponent: string;
  started: boolean;
  completed: boolean;
  winner: MatchSide | '';
  liberoOnCourt: boolean;
  liberoReplacedPlayerId: string;
  phase: MatchPhase;
  pendingSetWinner: MatchSide | '';
  initialServe: MatchSide;
  /** Optional Rotation Studio plan that seeded this match. */
  rotationPlanId: string;
  rotationPlanName: string;
  rotationSystem: string;
  startingFormationType: string;
};

export type CourtPlayer = {
  id: string;
  name: string;
  number: string;
  position: string;
  libero: boolean;
  captain: boolean;
  starter: boolean;
  photoUrl?: string;
};

export type LiveMatchRuntime = {
  homeScore: number;
  awayScore: number;
  set: number;
  homeSets: number;
  awaySets: number;
  serving: MatchSide;
  rotation: number;
  courtIds: string[];
  benchIds: string[];
  positions: Record<string, CourtPoint>;
  homeTimeouts: number;
  awayTimeouts: number;
  liberoOnCourt: boolean;
  liberoReplacedPlayerId: string;
  selectedPlayerId: string;
  phase: MatchPhase;
  pendingSetWinner: MatchSide | '';
  completed: boolean;
  winner: MatchSide | '';
};

export const LIVE_MATCH_STORAGE_KEY = 'scoreflow-live-match-v4';
export const LIVE_MATCH_STORAGE_KEY_LEGACY = 'scoreflow-live-match-v3';

export const DEFAULT_COURT_POINTS: CourtPoint[] = [
  { x: 12, y: 27 },
  { x: 27, y: 27 },
  { x: 42, y: 27 },
  { x: 12, y: 72 },
  { x: 27, y: 72 },
  { x: 42, y: 72 }
];
