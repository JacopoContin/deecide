"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CRITERIA_SUGGESTIONS,
  STEP_KEYS,
  countMissingScores,
  newId,
  reachableStep,
  scoreKey,
  type Decision,
  type Item,
  type Step,
} from "@/lib/decision";
import { saveDecision, updateDecision } from "@/lib/store";
import DecisionResults from "./DecisionResults";
import ListBuilder from "./ListBuilder";
import ManualEvaluation from "./ManualEvaluation";
import ManualWeighing from "./ManualWeighing";
import NavFooter from "./NavFooter";
import StepLayout from "./StepLayout";

type Undo = { label: string; snapshot: Decision };

const moveItem = (items: Item[], id: string, direction: -1 | 1) => {
  const i = items.findIndex((x) => x.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= items.length) return items;
  const next = [...items];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

export default function DecisionFlow({ decision, onHome }: { decision: Decision; onHome: () => void }) {
  const [undo, setUndo] = useState<Undo | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  const update = (change: (d: Decision) => Decision) => updateDecision(decision.id, change);
  const goTo = (step: Step) => update((d) => ({ ...d, step }));
  const stepIndex = STEP_KEYS.indexOf(decision.step);
  const reachable = reachableStep(decision);

  // Removing loses that item's answers, so it can be taken back for a few seconds
  const removeWithUndo = (kind: "options" | "criteria", id: string) => {
    const item = decision[kind].find((x) => x.id === id);
    if (!item) return;
    setUndo({ label: `Removed "${item.name}"`, snapshot: decision });
    update((d) => {
      const scores = Object.fromEntries(
        Object.entries(d.scores).filter(([key]) => !key.split(":").includes(id))
      );
      const weights = { ...d.weights };
      delete weights[id];
      return { ...d, [kind]: d[kind].filter((x) => x.id !== id), scores, weights };
    });
  };

  const listHandlers = (kind: "options" | "criteria") => ({
    items: decision[kind],
    onAdd: (name: string) => update((d) => ({ ...d, [kind]: [...d[kind], { id: newId(), name }] })),
    onRename: (id: string, name: string) =>
      update((d) => ({ ...d, [kind]: d[kind].map((x) => (x.id === id ? { ...x, name } : x)) })),
    onRemove: (id: string) => removeWithUndo(kind, id),
    onMove: (id: string, direction: -1 | 1) => update((d) => ({ ...d, [kind]: moveItem(d[kind], id, direction) })),
  });

  const layout = {
    title: decision.title,
    stepIndex,
    reachable,
    onStepSelect: (i: number) => goTo(STEP_KEYS[i]),
    onHome,
  };

  const missing = countMissingScores(decision);
  const unweighted = decision.criteria.filter((c) => decision.weights[c.id] === undefined).length;

  let screen;
  switch (decision.step) {
    case "options":
      screen = (
        <StepLayout
          {...layout}
          subtitle="What are you choosing between? Add at least two options."
          footer={<NavFooter onNext={() => goTo("criteria")} nextDisabled={decision.options.length < 2} />}
        >
          <ListBuilder
            key="options"
            {...listHandlers("options")}
            placeholder="Add an option"
            emptyText="No options yet. Add at least two."
          />
        </StepLayout>
      );
      break;

    case "criteria":
      screen = (
        <StepLayout
          {...layout}
          subtitle="What matters when choosing? Add the things you'll judge each option by."
          footer={
            <NavFooter
              onBack={() => goTo("options")}
              onNext={() => goTo("weigh")}
              nextDisabled={decision.criteria.length < 1}
            />
          }
        >
          <ListBuilder
            key="criteria"
            {...listHandlers("criteria")}
            placeholder="Add a criterion, e.g. Cost"
            emptyText="No criteria yet. Add at least one, or pick an idea above."
            suggestions={CRITERIA_SUGGESTIONS}
          />
        </StepLayout>
      );
      break;

    case "weigh":
      screen = (
        <StepLayout
          {...layout}
          subtitle={`How much does each one matter to you? Decide this before scoring.${
            unweighted ? ` ${unweighted} left.` : ""
          }`}
          footer={
            <NavFooter onBack={() => goTo("criteria")} onNext={() => goTo("score")} nextDisabled={unweighted > 0} />
          }
        >
          <ManualWeighing
            decision={decision}
            onWeight={(criterionId, weight) =>
              update((d) => ({ ...d, weights: { ...d.weights, [criterionId]: weight } }))
            }
          />
        </StepLayout>
      );
      break;

    case "score":
      screen = (
        <StepLayout
          {...layout}
          subtitle={`How good is each option for you on each criterion?${missing ? ` ${missing} left.` : " All done."}`}
          footer={
            <NavFooter
              onBack={() => goTo("weigh")}
              onNext={() => goTo("results")}
              nextLabel={missing ? `See results (${missing} unscored)` : "See results"}
              nextDisabled={reachable < 4}
            />
          }
        >
          <ManualEvaluation
            decision={decision}
            onScore={(optionId, criterionId, score) =>
              update((d) => ({ ...d, scores: { ...d.scores, [scoreKey(optionId, criterionId)]: score } }))
            }
          />
        </StepLayout>
      );
      break;

    case "results":
      screen = (
        <StepLayout
          {...layout}
          width="wide"
          footer={<NavFooter onBack={() => goTo("score")} backLabel="Edit scores" onNext={onHome} nextLabel="Done" />}
        >
          <DecisionResults
            decision={decision}
            onWeight={(criterionId, weight) =>
              update((d) => ({ ...d, weights: { ...d.weights, [criterionId]: weight } }))
            }
            onGut={(gut) => update((d) => ({ ...d, gut }))}
            onGoTo={goTo}
          />
        </StepLayout>
      );
      break;
  }

  return (
    <>
      {screen}
      {undo && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-[calc(5.5rem+var(--safe-bottom))] z-50 flex justify-center px-4"
        >
          <div className="flex items-center gap-3 rounded-xl border bg-popover py-1.5 pr-1.5 pl-4 text-sm shadow-lg">
            <span className="max-w-56 truncate">{undo.label}</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                saveDecision(undo.snapshot);
                setUndo(null);
              }}
            >
              Undo
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
