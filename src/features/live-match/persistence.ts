import type { MatchRecord, MatchSetRecord } from '../../types/workspace';
import type { LiveEvent, LiveMatchRuntime, LiveMatchState } from './types';
import { LIVE_MATCH_STORAGE_KEY, LIVE_MATCH_STORAGE_KEY_LEGACY } from './types';

export function cloneLiveState(state: LiveMatchState): LiveMatchState {
  return structuredClone(state);
}

export function toRuntime(state: LiveMatchState): LiveMatchRuntime {
  return {
    homeScore: state.homeScore,
    awayScore: state.awayScore,
    set: state.set,
    homeSets: state.homeSets,
    awaySets: state.awaySets,
    serving: state.serving,
    rotation: state.rotation,
    courtIds: [...state.courtIds],
    benchIds: [...state.benchIds],
    positions: { ...state.positions },
    homeTimeouts: state.homeTimeouts,
    awayTimeouts: state.awayTimeouts,
    liberoOnCourt: state.liberoOnCourt,
    liberoReplacedPlayerId: state.liberoReplacedPlayerId,
    selectedPlayerId: state.selectedPlayerId,
    phase: state.phase,
    pendingSetWinner: state.pendingSetWinner,
    completed: state.completed,
    winner: state.winner
  };
}

export function toPermanentEvents(events: LiveEvent[]): MatchRecord['events'] {
  return events.map((event) => ({
    id: event.id,
    kind: event.kind,
    label: event.label,
    at: event.at,
    atIso: event.atIso,
    setNumber: event.setNumber,
    homeScore: event.homeScore,
    awayScore: event.awayScore,
    playerId: event.playerId ?? '',
    side: event.side ?? ''
  }));
}

export function matchRecordPatch(state: LiveMatchState): Partial<MatchRecord> {
  return {
    sets: state.sets as MatchSetRecord[],
    status: state.completed ? 'completed' : 'live',
    winner: state.winner,
    completedAt: state.completed ? (state.sets[state.sets.length - 1]?.completedAt || new Date().toISOString()) : '',
    events: toPermanentEvents(state.events),
    runtime: toRuntime(state),
    rotationPlanId: state.rotationPlanId || undefined,
    rotationPlanName: state.rotationPlanName || undefined,
    rotationSystem: state.rotationSystem || undefined
  };
}

export function writeLocalLiveState(state: LiveMatchState): void {
  localStorage.setItem(LIVE_MATCH_STORAGE_KEY, JSON.stringify(state));
  localStorage.removeItem(LIVE_MATCH_STORAGE_KEY_LEGACY);
}

export function clearLocalLiveState(): void {
  localStorage.removeItem(LIVE_MATCH_STORAGE_KEY);
  localStorage.removeItem(LIVE_MATCH_STORAGE_KEY_LEGACY);
}

export function readLocalLiveState(): LiveMatchState | null {
  try {
    const raw = localStorage.getItem(LIVE_MATCH_STORAGE_KEY) ?? localStorage.getItem(LIVE_MATCH_STORAGE_KEY_LEGACY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveMatchState>;
    if (!parsed || typeof parsed !== 'object' || parsed.started !== true) return null;
    return normalizeLoadedState(parsed);
  } catch {
    return null;
  }
}

function normalizeLoadedState(parsed: Partial<LiveMatchState>): LiveMatchState {
  return {
    matchId: parsed.matchId ?? '',
    scheduleEventId: parsed.scheduleEventId ?? '',
    format: parsed.format ?? 'best-of-5',
    regularSetTarget: parsed.regularSetTarget ?? 25,
    decidingSetTarget: parsed.decidingSetTarget ?? 15,
    winByTwo: parsed.winByTwo ?? true,
    locationType: parsed.locationType ?? 'home',
    liberoPlayerId: parsed.liberoPlayerId ?? '',
    homeScore: Number(parsed.homeScore) || 0,
    awayScore: Number(parsed.awayScore) || 0,
    set: Number(parsed.set) || 1,
    homeSets: Number(parsed.homeSets) || 0,
    awaySets: Number(parsed.awaySets) || 0,
    sets: Array.isArray(parsed.sets) ? parsed.sets : [],
    serving: parsed.serving === 'away' ? 'away' : 'home',
    rotation: Number(parsed.rotation) || 1,
    courtIds: Array.isArray(parsed.courtIds) ? parsed.courtIds : [],
    benchIds: Array.isArray(parsed.benchIds) ? parsed.benchIds : [],
    positions: parsed.positions ?? {},
    selectedPlayerId: parsed.selectedPlayerId ?? '',
    events: Array.isArray(parsed.events) ? parsed.events.map(normalizeEvent) : [],
    homeTimeouts: Number(parsed.homeTimeouts) || 0,
    awayTimeouts: Number(parsed.awayTimeouts) || 0,
    opponent: parsed.opponent || 'Opponent',
    started: true,
    completed: Boolean(parsed.completed),
    winner: parsed.winner === 'home' || parsed.winner === 'away' ? parsed.winner : '',
    liberoOnCourt: Boolean(parsed.liberoOnCourt),
    liberoReplacedPlayerId: parsed.liberoReplacedPlayerId ?? '',
    phase: parsed.phase === 'set-complete' || parsed.phase === 'match-complete' ? parsed.phase : 'playing',
    pendingSetWinner: parsed.pendingSetWinner === 'home' || parsed.pendingSetWinner === 'away' ? parsed.pendingSetWinner : '',
    initialServe: parsed.initialServe === 'away' ? 'away' : 'home',
    rotationPlanId: parsed.rotationPlanId ?? '',
    rotationPlanName: parsed.rotationPlanName ?? '',
    rotationSystem: parsed.rotationSystem ?? '',
    startingFormationType: parsed.startingFormationType ?? ''
  };
}

function normalizeEvent(event: Partial<LiveEvent>): LiveEvent {
  return {
    id: event.id ?? `event-${Math.random().toString(36).slice(2)}`,
    kind: event.kind ?? 'system',
    label: event.label ?? '',
    at: event.at ?? '',
    atIso: event.atIso ?? new Date().toISOString(),
    setNumber: Number(event.setNumber) || 1,
    homeScore: Number(event.homeScore) || 0,
    awayScore: Number(event.awayScore) || 0,
    playerId: event.playerId,
    side: event.side
  };
}

export function stateFromMatchRecord(record: MatchRecord): LiveMatchState | null {
  if (!record.runtime && record.status === 'setup') return null;
  const runtime = record.runtime;
  return {
    matchId: record.id,
    scheduleEventId: record.scheduleEventId,
    format: record.format,
    regularSetTarget: record.regularSetTarget,
    decidingSetTarget: record.decidingSetTarget,
    winByTwo: record.winByTwo,
    locationType: record.locationType,
    liberoPlayerId: record.liberoPlayerId,
    homeScore: runtime?.homeScore ?? 0,
    awayScore: runtime?.awayScore ?? 0,
    set: runtime?.set ?? Math.max(1, record.sets.length + (record.status === 'completed' ? 0 : 1)),
    homeSets: runtime?.homeSets ?? record.sets.filter((set) => set.winner === 'home').length,
    awaySets: runtime?.awaySets ?? record.sets.filter((set) => set.winner === 'away').length,
    sets: record.sets,
    serving: runtime?.serving ?? record.initialServe,
    rotation: runtime?.rotation ?? 1,
    courtIds: runtime?.courtIds ?? [...record.startingPlayerIds],
    benchIds: runtime?.benchIds ?? [],
    positions: runtime?.positions ?? {},
    selectedPlayerId: runtime?.selectedPlayerId ?? record.startingPlayerIds[0] ?? '',
    events: (record.events ?? []).map((event) => ({
      id: event.id,
      kind: event.kind as LiveEvent['kind'],
      label: event.label,
      at: event.at,
      atIso: event.atIso,
      setNumber: event.setNumber,
      homeScore: event.homeScore,
      awayScore: event.awayScore,
      playerId: event.playerId || undefined,
      side: event.side === 'home' || event.side === 'away' ? event.side : undefined
    })),
    homeTimeouts: runtime?.homeTimeouts ?? 0,
    awayTimeouts: runtime?.awayTimeouts ?? 0,
    opponent: record.opponent,
    started: true,
    completed: record.status === 'completed',
    winner: record.winner,
    liberoOnCourt: runtime?.liberoOnCourt ?? false,
    liberoReplacedPlayerId: runtime?.liberoReplacedPlayerId ?? '',
    phase: runtime?.phase ?? (record.status === 'completed' ? 'match-complete' : 'playing'),
    pendingSetWinner: runtime?.pendingSetWinner ?? '',
    initialServe: record.initialServe,
    rotationPlanId: record.rotationPlanId ?? '',
    rotationPlanName: record.rotationPlanName ?? '',
    rotationSystem: record.rotationSystem ?? '',
    startingFormationType: ''
  };
}
