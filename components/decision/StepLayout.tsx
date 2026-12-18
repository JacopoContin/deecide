"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { STEPS } from "@/lib/decision";
import { HomeIcon } from "@/lib/icons";
import HowItWorksPanel, { HowItWorksButton } from "./HowItWorks";

type StepLayoutProps = {
  title: string;
  subtitle?: ReactNode;
  // 0-based index into STEPS
  stepIndex: number;
  // Furthest step that can be opened from the stepper
  reachable: number;
  onStepSelect: (index: number) => void;
  onHome: () => void;
  width?: "narrow" | "wide";
  footer?: ReactNode;
  children: ReactNode;
};

export default function StepLayout({
  title,
  subtitle,
  stepIndex,
  reachable,
  onStepSelect,
  onHome,
  width = "narrow",
  footer,
  children,
}: StepLayoutProps) {
  const container = cn("mx-auto w-full px-4", width === "wide" ? "max-w-3xl" : "max-w-xl");

  return (
    <div className="flex h-dvh">
      <div className="flex min-w-0 flex-1 flex-col pt-[var(--safe-top)]">
        <header className="shrink-0 border-b">
          <div className={cn(container, "pt-3 pb-2")}>
            <div className="flex items-start gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onHome}
                aria-label="All decisions"
                title="All decisions (saved automatically)"
                className="-ml-1.5 shrink-0 text-muted-foreground sm:mt-0.5"
              >
                <HomeIcon />
              </Button>
              <h1 className="min-w-0 flex-1 font-heading text-xl font-semibold break-words sm:text-2xl">{title}</h1>
              <HowItWorksButton className="-mr-1.5 shrink-0 sm:mt-0.5" />
            </div>

            {/* Stepper: every step up to the furthest reachable one can be revisited */}
            <nav aria-label="Steps" className="mt-2 -mx-1">
              <ol className="flex">
                {STEPS.map((label, i) => {
                  const current = i === stepIndex;
                  const disabled = i > reachable;
                  return (
                    <li key={label} className="flex-1">
                      <button
                        type="button"
                        disabled={disabled}
                        aria-current={current ? "step" : undefined}
                        onClick={() => onStepSelect(i)}
                        className={cn(
                          "flex w-full cursor-pointer flex-col gap-1.5 rounded-md px-1 pt-1 pb-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-default",
                          current ? "font-medium text-foreground" : disabled ? "text-muted-foreground/50" : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "h-0.5 w-full rounded-full",
                            i <= stepIndex ? "bg-primary" : i <= reachable ? "bg-primary/35" : "bg-border"
                          )}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className={cn(container, "py-4")}>{children}</div>
        </main>

        {footer && (
          <footer className="shrink-0 border-t bg-background pb-[var(--safe-bottom)]">
            <div className={cn(container, "py-3")}>{footer}</div>
          </footer>
        )}
      </div>
      <HowItWorksPanel stepIndex={stepIndex} />
    </div>
  );
}
