"use client";

import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { DEFAULT_WEIGHT, type Decision } from "@/lib/decision";
import WeightScale from "./WeightScale";

type ManualWeighingProps = {
  decision: Decision;
  onWeight: (criterionId: string, weight: number) => void;
};

export default function ManualWeighing({ decision, onWeight }: ManualWeighingProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col gap-5">
          {decision.criteria.map((criterion, i) => (
            <Fragment key={criterion.id}>
              {i > 0 && <Separator />}
              <div className="flex flex-col gap-2.5">
                <p className="text-sm font-medium break-words">{criterion.name}</p>
                <WeightScale
                  label={`Importance of ${criterion.name}`}
                  value={decision.weights[criterion.id]}
                  onChange={(value) => onWeight(criterion.id, value)}
                />
              </div>
            </Fragment>
          ))}
        </CardContent>
      </Card>

      <Button
        variant="outline"
        onClick={() => decision.criteria.forEach((c) => onWeight(c.id, DEFAULT_WEIGHT))}
        className="self-center"
      >
        They all matter the same
      </Button>
    </div>
  );
}
