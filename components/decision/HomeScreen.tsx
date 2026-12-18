"use client";

import { useEffect, useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VoiceOrb } from "@/components/voice/voice-orb";
import { AmbientBackground } from "@/components/effects/ambient-background";
import { ArrowRightIcon, ChevronRightIcon, CloseIcon, WinnerIcon } from "@/lib/icons";
import { EXAMPLE_TITLES, STEPS, STEP_KEYS, type Decision } from "@/lib/decision";
import { rankDecision } from "@/lib/results";

type HomeScreenProps = {
  decisions: Decision[];
  onStart: (title: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onSample: () => void;
};

const relativeTime = (timestamp: number) => {
  const minutes = Math.round((Date.now() - timestamp) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(timestamp).toLocaleDateString();
};

function statusOf(d: Decision) {
  if (d.step === "results" && d.options.length >= 2) {
    const ranking = rankDecision(d);
    const winners = ranking.filter((r) => r.rank === 1);
    return winners.length > 1 ? "Tie" : `${winners[0].option} wins`;
  }
  return `At ${STEPS[STEP_KEYS.indexOf(d.step)]}`;
}

export default function HomeScreen({ decisions, onStart, onOpen, onDelete, onSample }: HomeScreenProps) {
  const [title, setTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(null), 3000);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  const hasHistory = decisions.length > 0;

  return (
    <div className="relative isolate flex h-dvh flex-col overflow-y-auto pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
      <AmbientBackground variant="mesh" intensity={0.1} grain={0.4} />
      <div
        className={
          hasHistory
            ? "mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 pt-12 pb-8"
            : "mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 px-4 py-8"
        }
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <VoiceOrb size={hasHistory ? 72 : 112} glow={0.4} aria-hidden />
          <h1 className="font-heading text-4xl font-semibold sm:text-5xl">Deecide</h1>
          <p className="max-w-sm text-muted-foreground">
            Turn a hard choice into a few small, honest questions, and see which option fits what matters to you.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const value = title.trim();
              if (value) onStart(value);
            }}
          >
            <InputGroup className="h-12 rounded-2xl pointer-coarse:h-12">
              <InputGroupInput
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What are you deciding?"
                aria-label="What are you deciding?"
                autoFocus={!hasHistory}
                maxLength={200}
                className="pl-4"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="submit"
                  variant="default"
                  size="icon-sm"
                  disabled={!title.trim()}
                  aria-label="Start"
                  className="rounded-xl"
                >
                  <ArrowRightIcon />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </form>
          <div className="flex flex-wrap justify-center gap-1.5">
            {EXAMPLE_TITLES.map((example) => (
              <Button
                key={example}
                size="xs"
                variant="outline"
                className="rounded-full bg-background/40"
                onClick={() => setTitle(example)}
              >
                {example}
              </Button>
            ))}
          </div>
          {!hasHistory && (
            <Button variant="link" size="sm" className="self-center text-muted-foreground" onClick={onSample}>
              Or explore a finished example
            </Button>
          )}
        </div>

        {hasHistory && (
          <section aria-labelledby="past-decisions" className="flex flex-col gap-2">
            <h2 id="past-decisions" className="px-1 text-sm font-medium text-muted-foreground">
              Your decisions
            </h2>
            <ul className="flex flex-col gap-2">
              {decisions.map((d) => (
                <li key={d.id}>
                  <Card size="sm" className="flex-row items-center gap-1 bg-card/80 pr-1.5 pl-0 backdrop-blur">
                    <button
                      type="button"
                      onClick={() => onOpen(d.id)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg py-1 pl-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium break-words">{d.title}</span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          {d.step === "results" && <WinnerIcon className="size-3 text-primary" />}
                          {statusOf(d)} · {relativeTime(d.updatedAt)}
                        </span>
                      </span>
                      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                    <Button
                      variant={confirmDelete === d.id ? "destructive" : "ghost"}
                      size={confirmDelete === d.id ? "sm" : "icon-sm"}
                      aria-label={confirmDelete === d.id ? `Confirm delete ${d.title}` : `Delete ${d.title}`}
                      onClick={() => (confirmDelete === d.id ? onDelete(d.id) : setConfirmDelete(d.id))}
                      className="shrink-0 text-muted-foreground"
                    >
                      {confirmDelete === d.id ? "Delete" : <CloseIcon />}
                    </Button>
                  </Card>
                </li>
              ))}
            </ul>
            <p className="px-1 text-xs text-muted-foreground">Saved on this device only.</p>
          </section>
        )}
      </div>
    </div>
  );
}
