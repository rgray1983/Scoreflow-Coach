export type CoachModeId = 'today' | 'team' | 'prepare' | 'live' | 'review';

export type CoachMode = {
  id: CoachModeId;
  path: string;
  label: string;
  icon: string;
  title: string;
  match: (pathname: string) => boolean;
};

export const coachModes: readonly CoachMode[] = [
  {
    id: 'today',
    path: '/',
    label: 'Today',
    icon: '⌂',
    title: 'Today',
    match: (pathname) => pathname === '/'
  },
  {
    id: 'team',
    path: '/team',
    label: 'Team',
    icon: '◆',
    title: 'Team',
    match: (pathname) =>
      ['/team', '/rosters', '/players', '/teams', '/settings', '/tryouts', '/portal'].includes(pathname) ||
      pathname.startsWith('/tryouts/')
  },
  {
    id: 'prepare',
    path: '/prepare',
    label: 'Prepare',
    icon: '◇',
    title: 'Prepare',
    match: (pathname) => ['/prepare', '/schedule', '/practice', '/rotations'].includes(pathname)
  },
  {
    id: 'live',
    path: '/live-match',
    label: 'Live',
    icon: '▶',
    title: 'Live Match',
    match: (pathname) => pathname === '/live-match'
  },
  {
    id: 'review',
    path: '/review',
    label: 'Review',
    icon: '▥',
    title: 'Review',
    match: (pathname) =>
      pathname === '/review' ||
      pathname.startsWith('/review/') ||
      pathname === '/reports' ||
      pathname === '/trends'
  }
] as const;

export function resolveCoachMode(pathname: string): CoachMode {
  return coachModes.find((mode) => mode.match(pathname)) ?? coachModes[0];
}

export function pageTitleForPath(pathname: string): string {
  if (pathname.startsWith('/review/match/')) return 'Match Summary';
  if (pathname.startsWith('/tryouts/')) return 'Tryout Session';
  const deepTitles: Record<string, string> = {
    '/rosters': 'Roster',
    '/players': 'Players',
    '/teams': 'Program',
    '/settings': 'Settings',
    '/tryouts': 'Tryouts',
    '/portal': 'Team Portal',
    '/schedule': 'Schedule',
    '/practice': 'Practice',
    '/rotations': 'Rotation Studio',
    '/reports': 'Reports',
    '/trends': 'Trends',
    '/live-match': 'Live Match',
    '/review': 'Review'
  };
  return deepTitles[pathname] ?? resolveCoachMode(pathname).title;
}
