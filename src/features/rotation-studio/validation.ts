import type { Formation, FormationPlayerPosition, LogicalPoint } from './types';

export function clampPoint(point: LogicalPoint): LogicalPoint {
  return {
    x: Math.min(0.98, Math.max(0.02, point.x)),
    y: Math.min(0.96, Math.max(0.02, point.y))
  };
}

export function isBackRowZone(zone: 1 | 2 | 3 | 4 | 5 | 6): boolean {
  return zone === 1 || zone === 5 || zone === 6;
}

export function isFrontRowZone(zone: 1 | 2 | 3 | 4 | 5 | 6): boolean {
  return zone === 2 || zone === 3 || zone === 4;
}

/** Libero may only replace a back-row player — prefer back-row middle. */
export function pickLiberoReplacementTarget(
  playerPositions: FormationPlayerPosition[]
): FormationPlayerPosition | undefined {
  const backMiddles = playerPositions.filter(
    (item) =>
      item.playerId &&
      (item.role === 'middle1' || item.role === 'middle2') &&
      isBackRowZone(item.zone)
  );
  if (backMiddles[0]) return backMiddles[0];
  return playerPositions.find((item) => item.playerId && isBackRowZone(item.zone));
}

/** Repair illegal front-row libero replacements from older templates. */
export function sanitizeLiberoReplacement(formation: Formation): Formation {
  const replacement = formation.liberoReplacement;
  if (!replacement?.liberoPlayerId) return formation;
  if (!replacement.active) return formation;

  const current = formation.playerPositions.find((item) => item.playerId === replacement.replacedPlayerId);
  if (current && isBackRowZone(current.zone)) return formation;

  const nextTarget = pickLiberoReplacementTarget(formation.playerPositions);
  if (!nextTarget?.playerId) {
    return {
      ...formation,
      liberoReplacement: { ...replacement, active: false }
    };
  }

  return {
    ...formation,
    liberoReplacement: {
      ...replacement,
      replacedPlayerId: nextTarget.playerId,
      active: true
    }
  };
}

/** Lightweight left/right neighbor warning for same-row players. Not a hard rule engine. */
export function overlapWarnings(positions: FormationPlayerPosition[]): string[] {
  const warnings: string[] = [];
  const front = positions.filter((item) => isFrontRowZone(item.zone));
  const back = positions.filter((item) => isBackRowZone(item.zone));

  const checkRow = (row: FormationPlayerPosition[], label: string) => {
    const sorted = [...row].sort((a, b) => a.point.x - b.point.x);
    for (let index = 0; index < sorted.length - 1; index += 1) {
      if (sorted[index].point.x > sorted[index + 1].point.x + 0.001) {
        warnings.push(`${label} overlap risk between zone ${sorted[index].zone} and ${sorted[index + 1].zone}`);
      }
    }
  };

  checkRow(front, 'Front row');
  checkRow(back, 'Back row');
  return warnings;
}

export function updatePlayerPoint(formation: Formation, playerId: string, point: LogicalPoint): Formation {
  return {
    ...formation,
    playerPositions: formation.playerPositions.map((item) =>
      item.playerId === playerId ? { ...item, point: clampPoint(point) } : item
    )
  };
}

export function updateBallPoint(formation: Formation, point: LogicalPoint): Formation {
  return { ...formation, ballPosition: clampPoint(point) };
}
