import type { PracticeBlockInput, PracticePlan } from './types';
import { PRACTICE_STORAGE_KEY } from './types';

export function emptyPlan(eventId: string, teamId: string, seasonId: string): PracticePlan {
  return {
    eventId,
    teamId,
    seasonId,
    focus: '',
    coachNotes: '',
    completed: false,
    blocks: [],
    updatedAt: new Date().toISOString(),
    sourceMatchId: '',
    appliedFocusIds: []
  };
}

export function readPracticePlans(): PracticePlan[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(PRACTICE_STORAGE_KEY) ?? '[]') as PracticePlan[];
    return Array.isArray(parsed)
      ? parsed.map((plan) => ({
          ...emptyPlan(plan.eventId, plan.teamId, plan.seasonId),
          ...plan,
          blocks: plan.blocks ?? [],
          appliedFocusIds: plan.appliedFocusIds ?? [],
          sourceMatchId: plan.sourceMatchId ?? ''
        }))
      : [];
  } catch {
    return [];
  }
}

export function writePracticePlans(plans: PracticePlan[]): void {
  localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(plans));
}

export function makeBlockId(): string {
  return `block-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function upsertPlan(plans: PracticePlan[], next: PracticePlan): PracticePlan[] {
  const existing = plans.find((item) => item.eventId === next.eventId);
  if (existing) {
    return plans.map((item) => (item.eventId === next.eventId ? next : item));
  }
  return [...plans, next];
}

export function appendBlocks(plan: PracticePlan, inputs: PracticeBlockInput[]): PracticePlan {
  const existingTitles = new Set(plan.blocks.map((block) => block.title.toLowerCase()));
  const additions = inputs
    .filter((input) => !existingTitles.has(input.title.toLowerCase()))
    .map((input) => ({ ...input, id: makeBlockId() }));
  return {
    ...plan,
    blocks: [...plan.blocks, ...additions],
    updatedAt: new Date().toISOString()
  };
}
