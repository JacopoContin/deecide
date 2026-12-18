"use client";

import { useSyncExternalStore } from "react";
import type { Decision } from "./decision";

// Decisions live in this browser only. One key, one array, newest first.
const KEY = "deecide:decisions:v1";
const EMPTY: Decision[] = [];

let cache: Decision[] | null = null;
const listeners = new Set<() => void>();

function read(): Decision[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? parsed : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Decision[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): keep working in memory
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed the list
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDecisions() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function saveDecision(decision: Decision) {
  const others = read().filter((d) => d.id !== decision.id);
  write([{ ...decision, updatedAt: Date.now() }, ...others]);
}

export function updateDecision(id: string, change: (d: Decision) => Decision) {
  const current = read().find((d) => d.id === id);
  if (current) saveDecision(change(current));
}

export function deleteDecision(id: string) {
  write(read().filter((d) => d.id !== id));
}
