export type PracticeCategory =
  | 'Warm-up'
  | 'Serving'
  | 'Passing'
  | 'Setting'
  | 'Attacking'
  | 'Blocking'
  | 'Defense'
  | 'Team Play'
  | 'Conditioning'
  | 'Cooldown';

export type PracticeBlock = {
  id: string;
  title: string;
  category: PracticeCategory | string;
  duration: number;
  notes: string;
  equipment: string;
};

export type PracticePlan = {
  eventId: string;
  teamId: string;
  seasonId: string;
  focus: string;
  coachNotes: string;
  completed: boolean;
  blocks: PracticeBlock[];
  updatedAt: string;
  /** Match that seeded focus / suggested drills (Phase 5). */
  sourceMatchId?: string;
  appliedFocusIds?: string[];
};

export type PracticeBlockInput = Omit<PracticeBlock, 'id'>;

export const PRACTICE_CATEGORIES: PracticeCategory[] = [
  'Warm-up',
  'Serving',
  'Passing',
  'Setting',
  'Attacking',
  'Blocking',
  'Defense',
  'Team Play',
  'Conditioning',
  'Cooldown'
];

export const PRACTICE_STORAGE_KEY = 'scoreflow-coach-practice-plans-v1';
