import type { MatchFormat, MatchSide } from '../../types/workspace';
import type { RotationSystem } from '../rotation-studio';

export type TeamMatchDefaults = {
  defaultMatchFormat: MatchFormat;
  defaultRegularSetTarget: number;
  defaultDecidingSetTarget: number;
  defaultWinByTwo: boolean;
  defaultInitialServe: MatchSide;
  defaultRotationSystem: RotationSystem;
};

export const DEFAULT_TEAM_SETTINGS: TeamMatchDefaults = {
  defaultMatchFormat: 'best-of-5',
  defaultRegularSetTarget: 25,
  defaultDecidingSetTarget: 15,
  defaultWinByTwo: true,
  defaultInitialServe: 'home',
  defaultRotationSystem: '5-1'
};

export const SET_TARGET_OPTIONS = [15, 21, 25] as const;
export const DECIDING_TARGET_OPTIONS = [15, 21, 25] as const;

export function normalizeTeamDefaults(input?: Partial<TeamMatchDefaults> | null): TeamMatchDefaults {
  return {
    defaultMatchFormat:
      input?.defaultMatchFormat === 'best-of-3' || input?.defaultMatchFormat === 'best-of-5'
        ? input.defaultMatchFormat
        : DEFAULT_TEAM_SETTINGS.defaultMatchFormat,
    defaultRegularSetTarget: Number(input?.defaultRegularSetTarget) || DEFAULT_TEAM_SETTINGS.defaultRegularSetTarget,
    defaultDecidingSetTarget: Number(input?.defaultDecidingSetTarget) || DEFAULT_TEAM_SETTINGS.defaultDecidingSetTarget,
    defaultWinByTwo: input?.defaultWinByTwo ?? DEFAULT_TEAM_SETTINGS.defaultWinByTwo,
    defaultInitialServe: input?.defaultInitialServe === 'away' ? 'away' : 'home',
    defaultRotationSystem: isRotationSystem(input?.defaultRotationSystem)
      ? input!.defaultRotationSystem!
      : DEFAULT_TEAM_SETTINGS.defaultRotationSystem
  };
}

function isRotationSystem(value: unknown): value is RotationSystem {
  return (
    value === '4-2' ||
    value === '5-1' ||
    value === '5-1-no-libero' ||
    value === '6-2' ||
    value === '6-2-no-libero' ||
    value === 'custom'
  );
}

export function formatLabel(format: MatchFormat): string {
  return format === 'best-of-3' ? 'Best of 3' : 'Best of 5';
}
