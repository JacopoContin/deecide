import { DEFAULT_WEIGHT, MAX_SCORE, MAX_WEIGHT, MIN_SCORE, MIN_WEIGHT, scoreKey, type Decision } from "./decision";

export type ScoreOf = (optionIndex: number, criterionIndex: number) => number;
export type WeightOf = (criterionIndex: number) => number;

export type RankedOption = {
  option: string;
  optionIndex: number;
  rank: number;
  // Weighted average mapped onto 0–100, so results read the same whatever the number of criteria
  fit: number;
};

export type Verdict = "tie" | "close" | "narrow" | "clear";

export type Reason = {
  criterionIndex: number;
  winnerScore: number;
  runnerUpScore: number;
  // Fit points this criterion adds to (positive) or takes from (negative) the winner's lead
  impact: number;
};

export type Flip = {
  criterionIndex: number;
  from: number;
  to: number;
  newWinner: number;
};

const fitOf = (optionIndex: number, criteriaCount: number, scoreOf: ScoreOf, weightOf: WeightOf) => {
  let sum = 0;
  let totalWeight = 0;
  for (let ci = 0; ci < criteriaCount; ci++) {
    sum += scoreOf(optionIndex, ci) * weightOf(ci);
    totalWeight += weightOf(ci);
  }
  // Nothing matters: every option is neutral
  if (totalWeight === 0) return 50;
  return ((sum / totalWeight - MIN_SCORE) / (MAX_SCORE - MIN_SCORE)) * 100;
};

// Rounded once here so every screen shows, compares and ties on the same numbers
export function rankOptions(options: string[], criteriaCount: number, scoreOf: ScoreOf, weightOf: WeightOf) {
  const sorted = options
    .map((option, optionIndex) => ({
      option,
      optionIndex,
      fit: Math.round(fitOf(optionIndex, criteriaCount, scoreOf, weightOf)),
    }))
    .sort((a, b) => b.fit - a.fit || a.optionIndex - b.optionIndex);

  // Equal fit shares a rank: 1, 1, 3
  return sorted.map((entry) => ({
    ...entry,
    rank: sorted.findIndex((other) => other.fit === entry.fit) + 1,
  })) satisfies RankedOption[];
}

export function verdictOf(ranking: RankedOption[]): { verdict: Verdict; gap: number } {
  const gap = ranking.length > 1 ? ranking[0].fit - ranking[1].fit : 100;
  const verdict: Verdict = gap === 0 ? "tie" : gap < 5 ? "close" : gap < 15 ? "narrow" : "clear";
  return { verdict, gap };
}

// What separates the leader from the next option, biggest effect first
export function reasonsFor(
  winner: number,
  runnerUp: number,
  criteriaCount: number,
  scoreOf: ScoreOf,
  weightOf: WeightOf
): Reason[] {
  let totalWeight = 0;
  for (let ci = 0; ci < criteriaCount; ci++) totalWeight += weightOf(ci);
  const toFitPoints = 100 / ((MAX_SCORE - MIN_SCORE) * (totalWeight || 1));

  return Array.from({ length: criteriaCount }, (_, ci) => {
    const winnerScore = scoreOf(winner, ci);
    const runnerUpScore = scoreOf(runnerUp, ci);
    return {
      criterionIndex: ci,
      winnerScore,
      runnerUpScore,
      impact: (winnerScore - runnerUpScore) * weightOf(ci) * toFitPoints,
    };
  }).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact) || a.criterionIndex - b.criterionIndex);
}

// The smallest single importance change that gives a different (or, from a tie, a single) winner
export function smallestFlip(
  options: string[],
  criteriaCount: number,
  scoreOf: ScoreOf,
  weightOf: WeightOf
): Flip | null {
  const current = rankOptions(options, criteriaCount, scoreOf, weightOf);
  const currentWinners = current.filter((r) => r.rank === 1).map((r) => r.optionIndex);
  let best: (Flip & { distance: number }) | null = null;

  for (let ci = 0; ci < criteriaCount; ci++) {
    const from = weightOf(ci);
    for (let to = MIN_WEIGHT; to <= MAX_WEIGHT; to++) {
      if (to === from) continue;
      const distance = Math.abs(to - from);
      if (best && distance >= best.distance) continue;

      const tweaked: WeightOf = (c) => (c === ci ? to : weightOf(c));
      const next = rankOptions(options, criteriaCount, scoreOf, tweaked);
      const nextWinners = next.filter((r) => r.rank === 1);
      if (nextWinners.length !== 1) continue;
      const newWinner = nextWinners[0].optionIndex;
      const changed = currentWinners.length > 1 || newWinner !== currentWinners[0];
      if (changed) best = { criterionIndex: ci, from, to, newWinner, distance };
    }
  }

  if (!best) return null;
  return { criterionIndex: best.criterionIndex, from: best.from, to: best.to, newWinner: best.newWinner };
}

// Index-based accessors for a stored decision; missing answers count as neutral
export function accessorsFor(d: Decision) {
  const scoreOf: ScoreOf = (oi, ci) => d.scores[scoreKey(d.options[oi].id, d.criteria[ci].id)] ?? 0;
  const weightOf: WeightOf = (ci) => d.weights[d.criteria[ci].id] ?? DEFAULT_WEIGHT;
  return { scoreOf, weightOf };
}

export function rankDecision(d: Decision) {
  const { scoreOf, weightOf } = accessorsFor(d);
  return rankOptions(
    d.options.map((o) => o.name),
    d.criteria.length,
    scoreOf,
    weightOf
  );
}
