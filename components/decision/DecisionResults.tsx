"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeftIcon, InsightIcon, RestartIcon, WinnerIcon } from "@/lib/icons";
import { DEFAULT_WEIGHT, WEIGHT_SCALE, formatSigned } from "@/lib/decision";
import { rankOptions, reasonsFor, smallestFlip, verdictOf, type RankedOption, type Verdict } from "@/lib/results";
import StepLayout from "./StepLayout";
import ScoreBadge from "./ScoreBadge";

type DecisionResultsProps = {
  decisionTitle: string;
  options: string[];
  criteria: string[];
  getScore: (optionIndex: number, criterionIndex: number) => number | undefined;
  getWeight: (criterionIndex: number) => number | undefined;
  onWeight: (criterionIndex: number, weight: number) => void;
  onBack: () => void;
  onRestart: () => void;
};

const VERDICT_TEXT: Record<Verdict, string> = {
  tie: "It's a tie",
  close: "Too close to call",
  narrow: "Narrow win",
  clear: "Clear winner",
};

const weightLabel = (weight: number) => WEIGHT_SCALE.find((w) => w.value === weight)?.label ?? String(weight);
const weightPhrase = (weight: number) =>
  (WEIGHT_SCALE.find((w) => w.value === weight)?.description ?? String(weight)).toLowerCase();
const joinNames = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;

export default function DecisionResults({
  decisionTitle,
  options,
  criteria,
  getScore,
  getWeight,
  onWeight,
  onBack,
  onRestart,
}: DecisionResultsProps) {
  const weightOf = (ci: number) => getWeight(ci) ?? DEFAULT_WEIGHT;
  const scoreOf = (oi: number, ci: number) => getScore(oi, ci) ?? 0;

  const ranking = rankOptions(options, criteria.length, scoreOf, weightOf);
  const { verdict, gap } = verdictOf(ranking);
  const winners = ranking.filter((r) => r.rank === 1);
  const leader = ranking[0];
  const runnerUp = ranking[1];
  const reasons = reasonsFor(leader.optionIndex, runnerUp.optionIndex, criteria.length, scoreOf, weightOf);
  const flip = smallestFlip(options, criteria.length, scoreOf, weightOf);

  return (
    <StepLayout title={decisionTitle} stepIndex={4} footer={<ResultsFooter onBack={onBack} onRestart={onRestart} />}>
      <div className="flex flex-col gap-4">
        {/* 1. The answer */}
        <Card className="items-center gap-2 bg-primary/10 px-4 py-6 text-center ring-primary/30">
          <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
            <WinnerIcon className="size-4" />
            {VERDICT_TEXT[verdict]}
          </p>
          <h2 className="font-heading text-3xl font-semibold break-words sm:text-4xl">
            {joinNames(winners.map((w) => w.option))}
          </h2>
          <p className="text-sm text-muted-foreground">
            {verdict === "tie"
              ? `Both fit your priorities ${leader.fit}/100`
              : `Fits your priorities ${leader.fit}/100, ${gap} ${gap === 1 ? "point" : "points"} ahead of ${runnerUp.option}`}
          </p>
        </Card>

        {/* 2. The full ranking, only worth showing beyond a head-to-head */}
        {options.length > 2 && <Ranking ranking={ranking} />}

        {/* 3. Why */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              {verdict === "tie" ? "Where they differ" : `Why ${leader.option} comes out ahead`}
            </CardTitle>
            <CardDescription>
              Compared with {runnerUp.option}, weighted by importance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Reasons
              reasons={reasons}
              criteria={criteria}
              weightOf={weightOf}
              leader={leader.option}
              runnerUp={runnerUp.option}
            />
          </CardContent>
        </Card>

        {/* 4. How fragile the answer is */}
        <Card size="sm" className="flex-row items-start gap-3 px-4">
          <InsightIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
            {flip ? (
              <>
                <p>
                  <span className="font-medium">{options[flip.newWinner]}</span>
                  {verdict === "tie" ? " pulls ahead" : " would win"} if{" "}
                  <span className="font-medium">{criteria[flip.criterionIndex]}</span> were{" "}
                  {weightPhrase(flip.to)} (now {weightPhrase(flip.from)}).
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="self-start"
                  onClick={() => onWeight(flip.criterionIndex, flip.to)}
                >
                  Try it
                </Button>
              </>
            ) : (
              <p>
                Solid result: no single change in importance changes the winner.
              </p>
            )}
          </div>
        </Card>

        {/* 5. Every number, with importance editable in place */}
        <Breakdown
          ranking={ranking}
          criteria={criteria}
          scoreOf={scoreOf}
          weightOf={weightOf}
          onWeight={onWeight}
        />
      </div>
    </StepLayout>
  );
}

function Ranking({ ranking }: { ranking: RankedOption[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Ranking</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-3">
          {ranking.map((r) => (
            <li key={r.optionIndex} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">
                  <span className="mr-2 text-muted-foreground tabular-nums">{r.rank}.</span>
                  <span className={cn(r.rank === 1 && "font-semibold")}>{r.option}</span>
                </span>
                <span className="font-medium tabular-nums">{r.fit}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full", r.rank === 1 ? "bg-primary" : "bg-foreground/30")}
                  style={{ width: `${Math.max(r.fit, 2)}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function Reasons({
  reasons,
  criteria,
  weightOf,
  leader,
  runnerUp,
}: {
  reasons: ReturnType<typeof reasonsFor>;
  criteria: string[];
  weightOf: (ci: number) => number;
  leader: string;
  runnerUp: string;
}) {
  const differing = reasons.filter((r) => r.impact !== 0);
  const same = reasons.filter((r) => r.impact === 0);
  const maxImpact = Math.max(...differing.map((r) => Math.abs(r.impact)), 1);

  return (
    <div className="flex flex-col gap-4">
      {differing.length === 0 ? (
        <p className="text-sm text-muted-foreground">They scored the same on every criterion.</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {differing.map((r) => {
            const helps = r.impact > 0;
            return (
              <li key={r.criterionIndex} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words">
                    <span className="font-medium">{criteria[r.criterionIndex]}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {weightLabel(weightOf(r.criterionIndex))} importance
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs font-medium tabular-nums",
                      helps ? "text-success-foreground" : "text-destructive-foreground"
                    )}
                  >
                    {helps ? "+" : "\u2212"}
                    {Math.round(Math.abs(r.impact))} pts
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", helps ? "bg-success" : "bg-destructive")}
                      style={{ width: `${(Math.abs(r.impact) / maxImpact) * 100}%` }}
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                    {formatSigned(r.winnerScore)} vs {formatSigned(r.runnerUpScore)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Scores read as {leader} vs {runnerUp}.
        {same.length > 0 && ` Same on ${same.map((r) => criteria[r.criterionIndex]).join(", ")}.`}
      </p>
    </div>
  );
}

function WeightPicker({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-0.5">
      {WEIGHT_SCALE.map((level) => (
        <button
          key={level.value}
          type="button"
          role="radio"
          aria-checked={value === level.value}
          aria-label={level.description}
          title={level.description}
          onClick={() => onChange(level.value)}
          className="group grid h-6 w-3.5 cursor-pointer place-items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:h-8 pointer-coarse:w-4"
        >
          <span
            className={cn(
              "h-3 w-2 rounded-sm transition-colors pointer-coarse:w-2.5",
              level.value <= value ? "bg-primary" : "bg-muted group-hover:bg-foreground/20"
            )}
          />
        </button>
      ))}
    </div>
  );
}

function Breakdown({
  ranking,
  criteria,
  scoreOf,
  weightOf,
  onWeight,
}: {
  ranking: RankedOption[];
  criteria: string[];
  scoreOf: (oi: number, ci: number) => number;
  weightOf: (ci: number) => number;
  onWeight: (ci: number, weight: number) => void;
}) {
  // Most important first; ties keep the order they were entered in
  const rows = criteria.map((_, ci) => ci).sort((a, b) => weightOf(b) - weightOf(a) || a - b);

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle className="text-base font-semibold">Breakdown</CardTitle>
        <CardDescription>Change importance here and everything above updates.</CardDescription>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-left font-medium">Criterion & importance</th>
              {ranking.map((r) => (
                <th key={r.optionIndex} className="min-w-16 px-2 py-2.5 text-center font-medium">
                  <span className={cn("break-words", r.rank === 1 && "text-foreground")}>{r.option}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((ci) => (
              <tr key={ci} className="border-b">
                <td className="px-4 py-2.5">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="break-words">{criteria[ci]}</span>
                    <WeightPicker
                      value={weightOf(ci)}
                      onChange={(w) => onWeight(ci, w)}
                      label={`Importance of ${criteria[ci]}`}
                    />
                  </div>
                </td>
                {ranking.map((r) => (
                  <td key={r.optionIndex} className="px-2 py-2.5 text-center">
                    <ScoreBadge score={scoreOf(r.optionIndex, ci)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td className="px-4 py-3">
                Fit
              </td>
              {ranking.map((r) => (
                <td
                  key={r.optionIndex}
                  className={cn("px-2 py-3 text-center tabular-nums", r.rank === 1 ? "text-primary" : "text-muted-foreground")}
                >
                  {r.fit}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

// "New decision" wipes everything, so it is secondary and asks for a second tap
function ResultsFooter({ onBack, onRestart }: { onBack: () => void; onRestart: () => void }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(timer);
  }, [confirming]);

  return (
    <div className="flex gap-3">
      <Button size="lg" variant="secondary" onClick={onBack} className="flex-1">
        <ChevronLeftIcon data-icon="inline-start" /> Edit
      </Button>
      <Button
        size="lg"
        variant={confirming ? "destructive" : "outline"}
        onClick={() => (confirming ? onRestart() : setConfirming(true))}
        className="flex-1"
      >
        <RestartIcon data-icon="inline-start" /> {confirming ? "Tap again to discard" : "New decision"}
      </Button>
    </div>
  );
}
