export type CoachProfile = {
  displayName: string;
  title: string;
  photoUrl: string;
  initials: string;
};

export const DEFAULT_COACH_PROFILE: CoachProfile = {
  displayName: 'Richie',
  title: 'Head Coach',
  photoUrl: '',
  initials: 'RG'
};

export function hydrateCoachProfile(input?: Partial<CoachProfile> | null): CoachProfile {
  const displayName = input?.displayName?.trim() || DEFAULT_COACH_PROFILE.displayName;
  const initials =
    input?.initials?.trim().toUpperCase().slice(0, 3) ||
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() ||
    DEFAULT_COACH_PROFILE.initials;
  return {
    displayName,
    title: input?.title?.trim() || DEFAULT_COACH_PROFILE.title,
    photoUrl: input?.photoUrl ?? '',
    initials
  };
}
