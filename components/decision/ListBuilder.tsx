"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { AddIcon, ChevronDownIcon, ChevronUpIcon, CloseIcon } from "@/lib/icons";
import { sameName, type Item } from "@/lib/decision";

type ListBuilderProps = {
  items: Item[];
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  placeholder: string;
  emptyText: string;
  suggestions?: string[];
};

export default function ListBuilder({
  items,
  onAdd,
  onRename,
  onRemove,
  onMove,
  placeholder,
  emptyText,
  suggestions = [],
}: ListBuilderProps) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isTaken = (name: string, exceptId?: string) => items.some((i) => i.id !== exceptId && sameName(i.name, name));

  const handleAdd = () => {
    const value = input.trim();
    if (!value) return;
    if (isTaken(value)) {
      // Keep the text so it can be tweaked rather than retyped
      setError(`"${value}" is already on the list`);
      return;
    }
    onAdd(value);
    setInput("");
    setError(null);
    // Stay in the field (even after tapping +) so several items can be typed in a row
    inputRef.current?.focus();
  };

  const openSuggestions = suggestions.filter((s) => !isTaken(s)).slice(0, 8);

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
        className="flex flex-col gap-1.5"
      >
        <InputGroup className="h-11">
          <InputGroupInput
            ref={inputRef}
            autoFocus
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "list-builder-error" : undefined}
            maxLength={200}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton type="submit" variant="default" size="icon-sm" disabled={!input.trim()} aria-label="Add">
              <AddIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {error && (
          <p id="list-builder-error" role="alert" className="px-1 text-xs text-destructive-foreground">
            {error}
          </p>
        )}
      </form>

      {openSuggestions.length > 0 && items.length < 8 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted-foreground">Ideas:</span>
          {openSuggestions.map((s) => (
            <Button key={s} size="xs" variant="outline" className="rounded-full" onClick={() => onAdd(s)}>
              <AddIcon data-icon="inline-start" /> {s}
            </Button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <Empty className="border border-dashed py-8">
          <EmptyHeader>
            <EmptyDescription>{emptyText}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li key={item.id}>
              <Card size="sm" className="flex-row items-center gap-1 pr-1.5 pl-3">
                <Badge variant="secondary" className="mr-2 tabular-nums">
                  {index + 1}
                </Badge>
                <EditableName
                  name={item.name}
                  onSave={(name) => {
                    if (isTaken(name, item.id)) return `"${name}" is already on the list`;
                    onRename(item.id, name);
                    return null;
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onMove(item.id, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${item.name} up`}
                  className="text-muted-foreground"
                >
                  <ChevronUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onMove(item.id, 1)}
                  disabled={index === items.length - 1}
                  aria-label={`Move ${item.name} down`}
                  className="text-muted-foreground"
                >
                  <ChevronDownIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="text-muted-foreground"
                >
                  <CloseIcon />
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Tap the name to edit it in place; Enter or leaving the field saves, Escape cancels
function EditableName({ name, onSave }: { name: string; onSave: (name: string) => string | null }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const value = draft.trim();
    if (!value || value === name) {
      setDraft(null);
      setError(null);
      return;
    }
    const problem = onSave(value);
    if (problem) {
      setError(problem);
      return;
    }
    setDraft(null);
    setError(null);
  };

  if (draft === null) {
    return (
      <button
        type="button"
        onClick={() => setDraft(name)}
        title="Tap to rename"
        className="min-w-0 flex-1 cursor-text rounded-md py-1.5 text-left text-sm break-words outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        {name}
      </button>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
      <input
        autoFocus
        value={draft}
        maxLength={200}
        aria-label={`Rename ${name}`}
        aria-invalid={error ? true : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          setError(null);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            setDraft(null);
            setError(null);
          }
        }}
        className={cn(
          "w-full rounded-md border bg-transparent px-2 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          error && "border-destructive"
        )}
      />
      {error && <p className="text-xs text-destructive-foreground">{error}</p>}
    </div>
  );
}
