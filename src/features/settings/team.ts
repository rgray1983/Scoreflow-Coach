import type { Team } from '../../types/workspace';
import { normalizeTeamDefaults, type TeamMatchDefaults } from './defaults';
import { hydratePortalSettings } from '../portal/settings';

export function hydrateTeam(
  team: Partial<Team> & Pick<Team, 'id' | 'organizationId' | 'name'>
): Team {
  const defaults = normalizeTeamDefaults(team as Partial<TeamMatchDefaults>);
  return {
    id: team.id,
    organizationId: team.organizationId,
    name: team.name,
    level: team.level ?? '',
    abbreviation: team.abbreviation ?? '',
    primaryColor: team.primaryColor || '#ef3340',
    secondaryColor: team.secondaryColor || '#f4c95d',
    homeCourt: team.homeCourt ?? '',
    logoUrl: team.logoUrl ?? '',
    archived: Boolean(team.archived),
    createdAt: team.createdAt ?? new Date().toISOString(),
    ...defaults,
    portalSettings: hydratePortalSettings(team.portalSettings)
  };
}
