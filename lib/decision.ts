// Weigh comes before Score: deciding what matters before rating options keeps
// the weights from being tuned, consciously or not, toward a favourite
export const STEPS = ["Options", "Criteria", "Weigh", "Score", "Results"] as const;
export type Step = "options" | "criteria" | "weigh" | "score" | "results";
export const STEP_KEYS: Step[] = ["options", "criteria", "weigh", "score", "results"];

export type Item = { id: string; name: string };

export type Gut = "happy" | "unsure" | "disappointed";

export type Decision = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  step: Step;
  options: Item[];
  criteria: Item[];
  // Keyed by `${optionId}:${criterionId}`, so editing or removing an item never shifts other answers
  scores: Record<string, number>;
  // Keyed by criterion id
  weights: Record<string, number>;
  gut?: Gut;
};

export const scoreKey = (optionId: string, criterionId: string) => `${optionId}:${criterionId}`;

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

export type ScoreLevel = {
  value: number;
  label: string;
  description: string;
  tone: "negative" | "neutral" | "positive";
};

// How well an option does on a criterion. Symmetric, so a real weakness costs as much as a strength earns.
export const SCORE_SCALE: ScoreLevel[] = [
  { value: -2, label: "Very bad", description: "A serious weakness here", tone: "negative" },
  { value: -1, label: "Bad", description: "Somewhat worse than you'd like", tone: "negative" },
  { value: 0, label: "Okay", description: "No real impact either way", tone: "neutral" },
  { value: 1, label: "Good", description: "A plus on this criterion", tone: "positive" },
  { value: 2, label: "Great", description: "Excels at this criterion", tone: "positive" },
];

export const MIN_SCORE = -2;
export const MAX_SCORE = 2;

// How much a criterion matters. "Not important" counts for nothing.
export const MIN_WEIGHT = 0;
export const MAX_WEIGHT = 4;
export const DEFAULT_WEIGHT = 2;

export type WeightLevel = {
  value: number;
  label: string;
  description: string;
};

export const WEIGHT_SCALE: WeightLevel[] = [
  { value: 0, label: "Not", description: "Not important" },
  { value: 1, label: "Low", description: "Slightly important" },
  { value: 2, label: "Medium", description: "Moderately important" },
  { value: 3, label: "High", description: "Very important" },
  { value: 4, label: "Critical", description: "Extremely important" },
];

export const getScoreLevel = (score: number | undefined) => SCORE_SCALE.find((level) => level.value === score);
export const getWeightLevel = (weight: number | undefined) => WEIGHT_SCALE.find((level) => level.value === weight);

// Uses a true minus sign (U+2212) so "−1" and "+1" line up
export const formatSigned = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `\u2212${-value}` : `${value}`);

export function createDecision(title: string): Decision {
  const now = Date.now();
  return {
    id: newId(),
    title,
    createdAt: now,
    updatedAt: now,
    step: "options",
    options: [],
    criteria: [],
    scores: {},
    weights: {},
  };
}

// Criteria marked "Not important" don't count, so they are never asked about
export const scoredCriteria = (d: Decision) => d.criteria.filter((c) => d.weights[c.id] !== 0);

export const countMissingScores = (d: Decision) => {
  const criteria = scoredCriteria(d);
  return d.options.reduce(
    (n, o) => n + criteria.filter((c) => d.scores[scoreKey(o.id, c.id)] === undefined).length,
    0
  );
};

// The furthest step the user can jump to without skipping required input
export function reachableStep(d: Decision): number {
  if (d.options.length < 2) return 0;
  if (d.criteria.length < 1) return 1;
  if (d.criteria.some((c) => d.weights[c.id] === undefined)) return 2;
  if (countMissingScores(d) === d.options.length * scoredCriteria(d).length) return 3;
  return 4;
}

export const SAMPLE_DECISION = (): Decision => {
  const d = createDecision("Which job offer should I take?");
  const o = ["Startup", "Big tech", "Stay put"].map((name) => ({ id: newId(), name }));
  const c = ["Salary", "Growth", "Work-life balance", "Commute", "Team"].map((name) => ({ id: newId(), name }));
  const s = [
    [0, 2, -1, 1, 2],
    [2, 1, 0, -1, 0],
    [0, -1, 2, 2, 1],
  ];
  const w = [3, 4, 3, 1, 2];
  d.options = o;
  d.criteria = c;
  o.forEach((opt, oi) => c.forEach((cr, ci) => (d.scores[scoreKey(opt.id, cr.id)] = s[oi][ci])));
  c.forEach((cr, ci) => (d.weights[cr.id] = w[ci]));
  d.step = "results";
  return d;
};

export const CRITERIA_SUGGESTIONS = [
  "Cost",
  "Time",
  "Quality",
  "Risk",
  "Gut feeling",
  "Long-term growth",
  "Stress",
  "Fun",
  "Effort",
  "Flexibility",
];

export const EXAMPLE_TITLES = ["Which job offer should I take?", "Where should we move?", "Which laptop should I buy?"];
