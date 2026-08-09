import { DEFAULT_COURT_POINTS, type LiveMatchState } from './types';

/** Rotate the home team one position (R1→R2…→R6→R1) and remapped court slots. */
export function rotateHomeCourt(state: LiveMatchState): LiveMatchState {
  if (state.courtIds.length === 0) {
    return {
      ...state,
      rotation: state.rotation === 6 ? 1 : state.rotation + 1
    };
  }
  const courtIds = [state.courtIds[state.courtIds.length - 1], ...state.courtIds.slice(0, -1)];
  const positions = { ...state.positions };
  courtIds.forEach((id, index) => {
    positions[id] = DEFAULT_COURT_POINTS[index];
  });
  return {
    ...state,
    rotation: state.rotation === 6 ? 1 : state.rotation + 1,
    courtIds,
    positions
  };
}

/**
 * Serve-aware point handling for the home team.
 * Side-out (home scores while away was serving) → home serve + automatic rotate.
 * Home scores while already serving → keep serve, no rotate.
 * Away scores → away serve, no home rotate.
 */
export function applyServeAwarePoint(state: LiveMatchState, scoringSide: 'home' | 'away'): LiveMatchState {
  const previousServe = state.serving;
  if (scoringSide === 'away') {
    return { ...state, serving: 'away' };
  }
  if (previousServe === 'away') {
    const rotated = rotateHomeCourt(state);
    return { ...rotated, serving: 'home' };
  }
  return { ...state, serving: 'home' };
}
