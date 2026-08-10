import type { Formation, FormationPlayerPosition } from './types';

/** Apply active libero replacement for court display without mutating stored court-role slots permanently. */
export function resolveVisiblePositions(formation: Formation): FormationPlayerPosition[] {
  const replacement = formation.liberoReplacement;
  if (!replacement?.active || !replacement.liberoPlayerId || !replacement.replacedPlayerId) {
    return formation.playerPositions;
  }
  return formation.playerPositions.map((position) => {
    if (position.playerId !== replacement.replacedPlayerId) return position;
    return {
      ...position,
      playerId: replacement.liberoPlayerId,
      role: 'libero'
    };
  });
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function planTeachBrief(input: {
  planName: string;
  teamName: string;
  systemLabel: string;
  rotationNumber: number;
  formationName: string;
  roles: Array<{ role: string; player: string; number: string }>;
}): string {
  const lines = [
    `ScoreFlow Coach · ${input.planName}`,
    `${input.teamName} · ${input.systemLabel}`,
    `R${input.rotationNumber} · ${input.formationName}`,
    '',
    'Roles:'
  ];
  for (const role of input.roles) {
    lines.push(`- ${role.role}: #${role.number || '—'} ${role.player || 'Unassigned'}`);
  }
  lines.push('', 'Teach from Rotation Studio · ScoreFlow Coach');
  return lines.join('\n');
}
