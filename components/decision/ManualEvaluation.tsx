"use client";

import { Fragment, useRef } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getWeightLevel, scoreKey, scoredCriteria, type Decision } from "@/lib/decision";
import ScoreScale from "./ScoreScale";

type ManualEvaluationProps = {
  decision: Decision;
  onScore: (optionId: string, criterionId: string, score: number) => void;
};

// One card per criterion with every option side by side: comparing options on the same
// question gives more consistent scores than rating each option on its own
export default function ManualEvaluation({ decision, onScore }: ManualEvaluationProps) {
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  const criteria = scoredCriteria(decision);
  const skipped = decision.criteria.filter((c) => decision.weights[c.id] === 0);

  const scoreOf = (optionId: string, criterionId: string) => decision.scores[scoreKey(optionId, criterionId)];
  const isComplete = (criterionId: string, extra?: string) =>
    decision.options.every((o) => o.id === extra || scoreOf(o.id, criterionId) !== undefined);

  const handleScore = (optionId: string, criterionId: string, value: number) => {
    const wasComplete = isComplete(criterionId);
    onScore(optionId, criterionId, value);
    // The card just got its last answer: bring the next unfinished criterion into view
    if (!wasComplete && isComplete(criterionId, optionId)) {
      const index = criteria.findIndex((c) => c.id === criterionId);
      const next = [...criteria.slice(index + 1), ...criteria.slice(0, index)].find((c) => !isComplete(c.id));
      const el = next && cardRefs.current.get(next.id);
      if (el) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(() => el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }), 250);
      }
    }
  };

  if (criteria.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Every criterion is marked Not important, so there is nothing to score. Go back to Weigh and raise at least one.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {criteria.map((criterion, ci) => {
        const done = decision.options.filter((o) => scoreOf(o.id, criterion.id) !== undefined).length;
        const complete = done === decision.options.length;
        return (
          <Card
            key={criterion.id}
            ref={(el) => {
              if (el) cardRefs.current.set(criterion.id, el);
              else cardRefs.current.delete(criterion.id);
            }}
            className="scroll-mt-4"
          >
            <CardHeader>
              <CardTitle className="text-lg font-semibold break-words">{criterion.name}</CardTitle>
              <CardDescription>
                {ci + 1} of {criteria.length} · {getWeightLevel(decision.weights[criterion.id])?.description ?? "Moderately important"}
              </CardDescription>
              <CardAction>
                <Badge
                  variant="secondary"
                  className={cn("tabular-nums", complete && "bg-success/15 text-success-foreground")}
                >
                  {done}/{decision.options.length}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {decision.options.map((option, oi) => (
                <Fragment key={option.id}>
                  {oi > 0 && <Separator />}
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium break-words">{option.name}</p>
                    <ScoreScale
                      label={`${option.name}, ${criterion.name}`}
                      value={scoreOf(option.id, criterion.id)}
                      onChange={(value) => handleScore(option.id, criterion.id, value)}
                    />
                  </div>
                </Fragment>
              ))}
            </CardContent>
          </Card>
        );
      })}

      {skipped.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          Skipped as not important: {skipped.map((c) => c.name).join(", ")}
        </p>
      )}
    </div>
  );
}
