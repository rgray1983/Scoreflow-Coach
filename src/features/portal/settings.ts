import type { TeamPortalSettings } from '../../types/workspace';

export const DEFAULT_PORTAL_SETTINGS: TeamPortalSettings = {
  shareSchedule: true,
  shareResults: true,
  shareStats: true,
  shareRecord: true,
  intro: ''
};

export function hydratePortalSettings(input?: Partial<TeamPortalSettings> | null): TeamPortalSettings {
  return {
    shareSchedule: input?.shareSchedule ?? DEFAULT_PORTAL_SETTINGS.shareSchedule,
    shareResults: input?.shareResults ?? DEFAULT_PORTAL_SETTINGS.shareResults,
    shareStats: input?.shareStats ?? DEFAULT_PORTAL_SETTINGS.shareStats,
    shareRecord: input?.shareRecord ?? DEFAULT_PORTAL_SETTINGS.shareRecord,
    intro: input?.intro?.trim() ?? DEFAULT_PORTAL_SETTINGS.intro
  };
}
