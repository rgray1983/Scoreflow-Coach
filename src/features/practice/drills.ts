import type { PracticeBlockInput } from './types';

export const QUICK_DRILLS: PracticeBlockInput[] = [
  { title: 'Dynamic warm-up', category: 'Warm-up', duration: 10, equipment: 'Cones', notes: '' },
  { title: 'Serve receive lanes', category: 'Passing', duration: 20, equipment: 'Volleyballs, cones', notes: '' },
  { title: 'Setter target work', category: 'Setting', duration: 15, equipment: 'Targets, volleyballs', notes: '' },
  { title: 'Six-on-six wash', category: 'Team Play', duration: 25, equipment: 'Full court', notes: '' },
  { title: 'Pressure serving', category: 'Serving', duration: 15, equipment: 'Volleyballs', notes: '' },
  { title: 'Cool down and review', category: 'Cooldown', duration: 10, equipment: '', notes: '' }
];

/** Match-summary focus ids → suggested practice blocks. */
const FOCUS_DRILLS: Record<string, PracticeBlockInput[]> = {
  'attack-errors': [
    {
      title: 'Approach & shot selection',
      category: 'Attacking',
      duration: 20,
      equipment: 'Volleyballs, boxes',
      notes: 'From match: clean approaches; tip / roll / line options under pressure.'
    },
    {
      title: 'Transition attack wash',
      category: 'Team Play',
      duration: 20,
      equipment: 'Full court',
      notes: 'From match: first-ball side-out after dig or free ball.'
    }
  ],
  'serve-errors': [
    {
      title: 'Pressure serving',
      category: 'Serving',
      duration: 15,
      equipment: 'Volleyballs',
      notes: 'From match: start in the court, then add pace and zone pressure.'
    },
    {
      title: 'Serve + first pass',
      category: 'Serving',
      duration: 15,
      equipment: 'Volleyballs, cones',
      notes: 'From match: serve must put the opponent out of system without missing.'
    }
  ],
  defense: [
    {
      title: 'Dig to target',
      category: 'Defense',
      duration: 20,
      equipment: 'Volleyballs, targets',
      notes: 'From match: raise defensive contacts and first touch quality.'
    },
    {
      title: 'Block touch + dig',
      category: 'Blocking',
      duration: 15,
      equipment: 'Volleyballs, antennae',
      notes: 'From match: soft block to defense, then transition.'
    }
  ],
  'pass-rating': [
    {
      title: 'Serve receive lanes',
      category: 'Passing',
      duration: 20,
      equipment: 'Volleyballs, cones',
      notes: 'From match: platform angle and seam communication on weak passers.'
    },
    {
      title: 'Pass rating ladder',
      category: 'Passing',
      duration: 15,
      equipment: 'Volleyballs',
      notes: 'From match: score every pass 0–3; chase average up.'
    }
  ],
  maintain: [
    {
      title: 'Serve receive lanes',
      category: 'Passing',
      duration: 15,
      equipment: 'Volleyballs, cones',
      notes: 'From match: reinforce first-ball side-out habits.'
    },
    {
      title: 'Six-on-six wash',
      category: 'Team Play',
      duration: 25,
      equipment: 'Full court',
      notes: 'From match: keep winning habits under live tempo.'
    }
  ]
};

export function drillsForFocusIds(focusIds: string[]): PracticeBlockInput[] {
  const seen = new Set<string>();
  const drills: PracticeBlockInput[] = [];
  const ids = focusIds.length > 0 ? focusIds : ['maintain'];
  for (const id of ids) {
    for (const drill of FOCUS_DRILLS[id] ?? []) {
      const key = drill.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      drills.push(drill);
    }
  }
  return drills;
}
