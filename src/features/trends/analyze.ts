import type { MatchEventRecord, MatchRecord, MatchSide } from '../../types/workspace';

export type ServingRun = {
  setNumber: number;
  points: number;
  startedAtScore: string;
  endedAtScore: string;
};

export type RotationBucket = {
  rotation: number;
  pointsFor: number;
  pointsAgainst: number;
  sideOuts: number;
};

export type MatchTrend = {
  matchId: string;
  opponent: string;
  completedAt: string;
  homePoints: number;
  awayPoints: number;
  sideOuts: number;
  sideOutChances: number;
  sideOutPct: number | null;
  longestServeRun: number;
  serveRuns: ServingRun[];
  rotations: RotationBucket[];
  bestRotation: number | null;
  weakestRotation: number | null;
};

export type SeasonTrends = {
  matchCount: number;
  matches: MatchTrend[];
  totals: {
    homePoints: number;
    awayPoints: number;
    sideOuts: number;
    sideOutChances: number;
    sideOutPct: number | null;
    longestServeRun: number;
  };
  rotations: RotationBucket[];
  bestRotation: number | null;
  weakestRotation: number | null;
  insights: TrendInsight[];
};

export type TrendInsight = {
  id: string;
  title: string;
  detail: string;
  tone: 'good' | 'warn' | 'info';
};

function ratio(part: number, whole: number): number | null {
  if (whole <= 0) return null;
  return part / whole;
}

export function formatPct(value: number | null): string {
  if (value === null) return '—';
  return `${Math.round(value * 100)}%`;
}

function emptyRotations(): RotationBucket[] {
  return Array.from({ length: 6 }, (_, index) => ({
    rotation: index + 1,
    pointsFor: 0,
    pointsAgainst: 0,
    sideOuts: 0
  }));
}

function parseRotationFromLabel(label: string): number | null {
  const match = label.match(/→\s*R([1-6])/i) || label.match(/\bR([1-6])\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 1 && value <= 6 ? value : null;
}

function isPlusPoint(label: string): boolean {
  return label.includes('+1');
}

function chronological(events: MatchEventRecord[]): MatchEventRecord[] {
  return [...events].sort((a, b) => {
    const aTime = a.atIso || '';
    const bTime = b.atIso || '';
    if (aTime && bTime && aTime !== bTime) return aTime.localeCompare(bTime);
    return 0;
  });
}

export function analyzeMatchTrends(match: MatchRecord): MatchTrend {
  const events = chronological(match.events ?? []);
  const rotations = emptyRotations();
  const serveRuns: ServingRun[] = [];

  let rotation = 1;
  let serving: MatchSide = match.initialServe || 'home';
  let homePoints = 0;
  let awayPoints = 0;
  let sideOuts = 0;
  let sideOutChances = 0;
  let currentRun = 0;
  let longestServeRun = 0;
  let runStart = '0–0';
  let activeRun: ServingRun | null = null;

  for (const event of events) {
    if (event.kind === 'system' && /Serve set to/i.test(event.label)) {
      serving = /Away/i.test(event.label) ? 'away' : 'home';
      currentRun = 0;
      activeRun = null;
      continue;
    }

    if (event.kind === 'rotation') {
      const parsed = parseRotationFromLabel(event.label);
      if (parsed) rotation = parsed;
      continue;
    }

    if (event.kind !== 'score' || !isPlusPoint(event.label)) continue;

    const side: MatchSide = event.side === 'away' ? 'away' : 'home';
    const bucket = rotations[rotation - 1];
    const scoreline = `${event.homeScore}–${event.awayScore}`;

    if (side === 'home') {
      homePoints += 1;
      bucket.pointsFor += 1;
      if (serving === 'away') {
        sideOutChances += 1;
        sideOuts += 1;
        bucket.sideOuts += 1;
        const parsed = parseRotationFromLabel(event.label);
        if (parsed) rotation = parsed;
        serving = 'home';
        currentRun = 1;
        runStart = scoreline;
        activeRun = {
          setNumber: event.setNumber,
          points: 1,
          startedAtScore: runStart,
          endedAtScore: scoreline
        };
      } else {
        currentRun += 1;
        if (activeRun) {
          activeRun.points = currentRun;
          activeRun.endedAtScore = scoreline;
        } else {
          activeRun = {
            setNumber: event.setNumber,
            points: currentRun,
            startedAtScore: runStart || scoreline,
            endedAtScore: scoreline
          };
        }
      }
      longestServeRun = Math.max(longestServeRun, currentRun);
    } else {
      awayPoints += 1;
      bucket.pointsAgainst += 1;
      if (serving === 'away') {
        sideOutChances += 1;
      }
      if (activeRun && activeRun.points > 0) {
        serveRuns.push(activeRun);
      }
      activeRun = null;
      currentRun = 0;
      serving = 'away';
    }
  }

  if (activeRun && activeRun.points > 0) {
    serveRuns.push(activeRun);
  }

  const scored = rotations.filter((item) => item.pointsFor + item.pointsAgainst > 0);
  const bestRotation =
    [...scored].sort((a, b) => b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst) || b.pointsFor - a.pointsFor)[0]
      ?.rotation ?? null;
  const weakestRotation =
    [...scored].sort((a, b) => a.pointsFor - a.pointsAgainst - (b.pointsFor - b.pointsAgainst) || a.pointsAgainst - b.pointsAgainst)[0]
      ?.rotation ?? null;

  return {
    matchId: match.id,
    opponent: match.opponent || 'Opponent',
    completedAt: match.completedAt || match.updatedAt,
    homePoints,
    awayPoints,
    sideOuts,
    sideOutChances,
    sideOutPct: ratio(sideOuts, sideOutChances),
    longestServeRun,
    serveRuns: serveRuns.sort((a, b) => b.points - a.points).slice(0, 5),
    rotations,
    bestRotation,
    weakestRotation
  };
}

export function buildSeasonTrends(matches: MatchRecord[]): SeasonTrends {
  const analyzed = matches.map(analyzeMatchTrends);
  const rotations = emptyRotations();
  let homePoints = 0;
  let awayPoints = 0;
  let sideOuts = 0;
  let sideOutChances = 0;
  let longestServeRun = 0;

  for (const match of analyzed) {
    homePoints += match.homePoints;
    awayPoints += match.awayPoints;
    sideOuts += match.sideOuts;
    sideOutChances += match.sideOutChances;
    longestServeRun = Math.max(longestServeRun, match.longestServeRun);
    for (const bucket of match.rotations) {
      const target = rotations[bucket.rotation - 1];
      target.pointsFor += bucket.pointsFor;
      target.pointsAgainst += bucket.pointsAgainst;
      target.sideOuts += bucket.sideOuts;
    }
  }

  const scored = rotations.filter((item) => item.pointsFor + item.pointsAgainst > 0);
  const bestRotation =
    [...scored].sort((a, b) => b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst) || b.pointsFor - a.pointsFor)[0]
      ?.rotation ?? null;
  const weakestRotation =
    [...scored].sort((a, b) => a.pointsFor - a.pointsAgainst - (b.pointsFor - b.pointsAgainst) || a.pointsAgainst - b.pointsAgainst)[0]
      ?.rotation ?? null;

  const sideOutPct = ratio(sideOuts, sideOutChances);
  const insights = buildInsights({
    matchCount: analyzed.length,
    sideOutPct,
    longestServeRun,
    bestRotation,
    weakestRotation,
    rotations,
    homePoints,
    awayPoints
  });

  return {
    matchCount: analyzed.length,
    matches: analyzed,
    totals: {
      homePoints,
      awayPoints,
      sideOuts,
      sideOutChances,
      sideOutPct,
      longestServeRun
    },
    rotations,
    bestRotation,
    weakestRotation,
    insights
  };
}

function buildInsights(input: {
  matchCount: number;
  sideOutPct: number | null;
  longestServeRun: number;
  bestRotation: number | null;
  weakestRotation: number | null;
  rotations: RotationBucket[];
  homePoints: number;
  awayPoints: number;
}): TrendInsight[] {
  const insights: TrendInsight[] = [];
  if (input.matchCount === 0) {
    return [
      {
        id: 'empty',
        title: 'Play matches to unlock trends',
        detail: 'Side-out rate, serving runs, and rotation differentials come from permanent Live Match score events.',
        tone: 'info'
      }
    ];
  }

  if (input.sideOutPct !== null) {
    insights.push({
      id: 'side-out',
      title: input.sideOutPct >= 0.55 ? 'Side-out pressure is healthy' : 'Side-out conversion needs work',
      detail: `Season side-out ${formatPct(input.sideOutPct)} across ${input.matchCount} match${input.matchCount === 1 ? '' : 'es'}.`,
      tone: input.sideOutPct >= 0.55 ? 'good' : 'warn'
    });
  }

  if (input.longestServeRun >= 4) {
    insights.push({
      id: 'serve-run',
      title: 'Serving runs create separation',
      detail: `Longest home serve run is ${input.longestServeRun} points — keep first-ball pressure after side-out.`,
      tone: 'good'
    });
  } else if (input.homePoints >= 10) {
    insights.push({
      id: 'serve-run-short',
      title: 'Extend serving runs',
      detail: `Longest home serve run is only ${input.longestServeRun}. Practice serve + transition chains.`,
      tone: 'warn'
    });
  }

  if (input.bestRotation && input.weakestRotation && input.bestRotation !== input.weakestRotation) {
    const best = input.rotations[input.bestRotation - 1];
    const weak = input.rotations[input.weakestRotation - 1];
    insights.push({
      id: 'rotation-gap',
      title: `R${input.bestRotation} outperforms R${input.weakestRotation}`,
      detail: `R${input.bestRotation} is +${best.pointsFor - best.pointsAgainst}; R${input.weakestRotation} is ${weak.pointsFor - weak.pointsAgainst >= 0 ? '+' : ''}${weak.pointsFor - weak.pointsAgainst}. Revisit that formation in Rotation Studio.`,
      tone: 'info'
    });
  }

  const pointDiff = input.homePoints - input.awayPoints;
  insights.push({
    id: 'point-margin',
    title: pointDiff >= 0 ? 'Point margin favors you' : 'Point margin trails',
    detail: `Tracked points ${input.homePoints}–${input.awayPoints} (${pointDiff >= 0 ? '+' : ''}${pointDiff}) from permanent score events.`,
    tone: pointDiff >= 0 ? 'good' : 'warn'
  });

  return insights.slice(0, 4);
}
