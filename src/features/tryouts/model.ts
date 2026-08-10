import type { TryoutCandidate, TryoutDecision, TryoutRecommendation } from '../../types/workspace';

export type TryoutRatingCategory = {
  id: string;
  label: string;
};

export const DEFAULT_TRYOUT_CATEGORIES: readonly TryoutRatingCategory[] = [
  { id: 'serving', label: 'Serving' },
  { id: 'passing', label: 'Passing' },
  { id: 'setting', label: 'Setting' },
  { id: 'attacking', label: 'Attacking' },
  { id: 'blocking', label: 'Blocking' },
  { id: 'defense', label: 'Defense' },
  { id: 'awareness', label: 'Court awareness' },
  { id: 'effort', label: 'Effort' }
] as const;

export const TRYOUT_POSITIONS = [
  'Outside Hitter',
  'Middle Blocker',
  'Opposite',
  'Setter',
  'Libero',
  'Defensive Specialist',
  'Unknown'
] as const;

export const DECISION_LABELS: Record<TryoutDecision, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  waitlist: 'Waitlist',
  declined: 'Declined'
};

export const RECOMMENDATION_LABELS: Record<Exclude<TryoutRecommendation, ''>, string> = {
  'strong-yes': 'Strong yes',
  yes: 'Yes',
  maybe: 'Maybe',
  no: 'No'
};

export function emptyRatings(categories: readonly TryoutRatingCategory[] = DEFAULT_TRYOUT_CATEGORIES): Record<string, number> {
  return Object.fromEntries(categories.map((category) => [category.id, 0]));
}

export function averageRating(ratings: Record<string, number>): number | null {
  const values = Object.values(ratings).filter((value) => value > 0);
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function formatAverage(value: number | null): string {
  if (value === null) return '—';
  return value.toFixed(1);
}

export function nextTryoutNumber(candidates: TryoutCandidate[]): string {
  const used = new Set(
    candidates
      .map((candidate) => Number.parseInt(candidate.tryoutNumber, 10))
      .filter((value) => Number.isFinite(value) && value > 0)
  );
  let next = 1;
  while (used.has(next)) next += 1;
  return String(next);
}

export function candidateDisplayName(candidate: Pick<TryoutCandidate, 'firstName' | 'lastName' | 'preferredName'>): string {
  const first = candidate.preferredName || candidate.firstName;
  return `${first} ${candidate.lastName}`.trim();
}

export function sortCandidates(candidates: TryoutCandidate[]): TryoutCandidate[] {
  return [...candidates].sort((a, b) => {
    const aNum = Number.parseInt(a.tryoutNumber, 10) || Number.MAX_SAFE_INTEGER;
    const bNum = Number.parseInt(b.tryoutNumber, 10) || Number.MAX_SAFE_INTEGER;
    if (aNum !== bNum) return aNum - bNum;
    return candidateDisplayName(a).localeCompare(candidateDisplayName(b));
  });
}

export function sessionCounts(candidates: TryoutCandidate[]) {
  return {
    total: candidates.length,
    checkedIn: candidates.filter((candidate) => candidate.checkedIn).length,
    accepted: candidates.filter((candidate) => candidate.decision === 'accepted').length,
    waitlist: candidates.filter((candidate) => candidate.decision === 'waitlist').length,
    declined: candidates.filter((candidate) => candidate.decision === 'declined').length,
    pending: candidates.filter((candidate) => candidate.decision === 'pending').length,
    converted: candidates.filter((candidate) => Boolean(candidate.convertedPlayerId)).length
  };
}
