import {
  formationByType,
  type Formation,
  type FormationType,
  type LogicalPoint,
  type RotationPlan
} from '../rotation-studio';
import { DEFAULT_COURT_POINTS, type CourtPoint, type LiveMatchState } from './types';

/**
 * Live court slots (DEFAULT_COURT_POINTS index) mapped to volleyball zones.
 * Home plays left of the net; player's left is screen-top.
 *
 *   y≈27 (L)     y≈72 (R)
 * x≈12 back:  Z5          Z1
 * x≈27 mid:   Z6          Z3
 * x≈42 front: Z4          Z2
 */
export const ZONE_TO_COURT_SLOT: Record<1 | 2 | 3 | 4 | 5 | 6, number> = {
  5: 0,
  6: 1,
  4: 2,
  1: 3,
  3: 4,
  2: 5
};

export const COURT_SLOT_TO_ZONE: Array<1 | 2 | 3 | 4 | 5 | 6> = [5, 6, 4, 1, 3, 2];

export type HandoffFormationPreference = 'home' | 'receive';

export type RotationHandoffSeed = {
  rotationPlanId: string;
  rotationPlanName: string;
  rotationSystem: RotationPlan['system'];
  startingFormationType: FormationType;
  startingPlayerIds: string[];
  liberoPlayerId: string;
  rotation: number;
  positions: Record<string, CourtPoint>;
  liberoOnCourt: boolean;
  liberoReplacedPlayerId: string;
};

export type PlanReadiness = {
  ok: boolean;
  reasons: string[];
  courtPlayerIds: string[];
  liberoPlayerId: string;
};

/** Map Rotation Studio logical court → Live Match % coordinates (home left). */
export function logicalToLivePoint(point: LogicalPoint): CourtPoint {
  return {
    x: 8 + point.y * 38,
    y: 18 + point.x * 64
  };
}

export function evaluatePlanReadiness(plan: RotationPlan, rotationNumber: number): PlanReadiness {
  const reasons: string[] = [];
  const rotation = plan.rotations.find((item) => item.number === rotationNumber);
  if (!rotation) {
    return { ok: false, reasons: [`Plan is missing rotation ${rotationNumber}.`], courtPlayerIds: [], liberoPlayerId: '' };
  }

  const formation =
    formationByType(plan, rotationNumber, 'home') ??
    formationByType(plan, rotationNumber, 'receive') ??
    rotation.formations[0];

  if (!formation) {
    return { ok: false, reasons: ['Plan has no formations for that rotation.'], courtPlayerIds: [], liberoPlayerId: '' };
  }

  const courtPlayerIds = formation.playerPositions
    .map((item) => item.playerId)
    .filter(Boolean);

  const unique = [...new Set(courtPlayerIds)];
  if (unique.length < 6) {
    reasons.push(`Need 6 on-court players in R${rotationNumber} (found ${unique.length}).`);
  }

  const requiredRoles = Object.entries(plan.roleAssignments).filter(([role, id]) => role !== 'libero' && Boolean(id));
  if (requiredRoles.length < 6 && plan.system !== 'custom') {
    reasons.push('Assign all on-court roles before using this plan in a match.');
  }

  const liberoPlayerId = plan.roleAssignments.libero ?? '';

  if (plan.useLibero && !liberoPlayerId) {
    reasons.push('Assign a Libero (or switch to a no-libero system).');
  }

  return {
    ok: reasons.length === 0 && unique.length >= 6,
    reasons,
    courtPlayerIds: unique.slice(0, 6),
    liberoPlayerId
  };
}

function pickFormation(
  plan: RotationPlan,
  rotationNumber: number,
  preference: HandoffFormationPreference
): Formation | undefined {
  const preferred = formationByType(plan, rotationNumber, preference);
  if (preferred?.playerPositions.some((item) => item.playerId)) return preferred;
  return (
    formationByType(plan, rotationNumber, 'home') ??
    formationByType(plan, rotationNumber, 'receive') ??
    plan.rotations.find((item) => item.number === rotationNumber)?.formations[0]
  );
}

/** Build Match Setup / Live seed values from a Rotation Plan. */
export function seedFromRotationPlan(
  plan: RotationPlan,
  options?: {
    rotation?: number;
    formationPreference?: HandoffFormationPreference;
  }
): RotationHandoffSeed | null {
  const rotation = Math.min(6, Math.max(1, options?.rotation ?? 1));
  const readiness = evaluatePlanReadiness(plan, rotation);
  if (!readiness.ok) return null;

  const preference = options?.formationPreference ?? 'home';
  const formation = pickFormation(plan, rotation, preference);
  if (!formation) return null;

  const byZone = new Map<number, string>();
  for (const spot of formation.playerPositions) {
    if (!spot.playerId) continue;
    byZone.set(spot.zone, spot.playerId);
  }

  const startingPlayerIds: string[] = [];
  const positions: Record<string, CourtPoint> = {};

  for (let slot = 0; slot < 6; slot += 1) {
    const zone = COURT_SLOT_TO_ZONE[slot];
    const playerId = byZone.get(zone);
    if (!playerId) return null;
    startingPlayerIds.push(playerId);
    const spot = formation.playerPositions.find((item) => item.playerId === playerId);
    positions[playerId] = spot
      ? logicalToLivePoint(spot.point)
      : DEFAULT_COURT_POINTS[slot];
  }

  const liberoPlayerId = readiness.liberoPlayerId;
  const replacement = formation.liberoReplacement;
  const liberoOnCourt = Boolean(
    replacement?.active &&
      replacement.liberoPlayerId &&
      startingPlayerIds.includes(replacement.liberoPlayerId)
  );

  return {
    rotationPlanId: plan.id,
    rotationPlanName: plan.name,
    rotationSystem: plan.system,
    startingFormationType: formation.type,
    startingPlayerIds,
    liberoPlayerId,
    rotation,
    positions,
    liberoOnCourt,
    liberoReplacedPlayerId: liberoOnCourt ? replacement?.replacedPlayerId ?? '' : ''
  };
}

/** Reposition current court players to a formation for the live rotation number. */
export function snapLiveToFormation(
  state: LiveMatchState,
  plan: RotationPlan,
  formationType: FormationType = 'receive'
): LiveMatchState | null {
  const formation = pickFormation(plan, state.rotation, formationType === 'home' ? 'home' : 'receive');
  if (!formation) return null;

  const positions = { ...state.positions };
  let moved = 0;
  for (const spot of formation.playerPositions) {
    if (!spot.playerId || !state.courtIds.includes(spot.playerId)) continue;
    positions[spot.playerId] = logicalToLivePoint(spot.point);
    moved += 1;
  }
  if (moved === 0) return null;

  return {
    ...state,
    positions
  };
}

export function systemShortLabel(system: string): string {
  switch (system) {
    case '4-2':
      return '4–2';
    case '5-1':
      return '5–1';
    case '5-1-no-libero':
      return '5–1';
    case '6-2':
      return '6–2';
    case '6-2-no-libero':
      return '6–2';
    case 'custom':
      return 'Custom';
    default:
      return system || 'Plan';
  }
}
