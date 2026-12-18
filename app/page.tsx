"use client";

import { useEffect, useSyncExternalStore } from "react";
import DecisionFlow from "@/components/decision/DecisionFlow";
import HomeScreen from "@/components/decision/HomeScreen";
import { SAMPLE_DECISION, createDecision } from "@/lib/decision";
import { decisionFromHash } from "@/lib/share";
import { deleteDecision, saveDecision, useDecisions } from "@/lib/store";

// The open decision lives in the URL (?d=<id>) so the browser back button returns home
const subscribeUrl = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
};
const readOpenId = () => new URLSearchParams(window.location.search).get("d");

const openDecision = (id: string | null) => {
  const url = id ? `?d=${encodeURIComponent(id)}` : window.location.pathname;
  window.history.pushState(null, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

export default function Home() {
  const decisions = useDecisions();
  const openId = useSyncExternalStore(subscribeUrl, readOpenId, () => null);
  const current = decisions.find((d) => d.id === openId);

  // A shared link (#d=…) becomes a new decision of your own
  useEffect(() => {
    const shared = decisionFromHash(window.location.hash);
    if (!shared) return;
    saveDecision(shared);
    window.history.replaceState(null, "", `?d=${encodeURIComponent(shared.id)}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  if (current) return <DecisionFlow key={current.id} decision={current} onHome={() => openDecision(null)} />;

  return (
    <HomeScreen
      decisions={decisions}
      onStart={(title) => {
        const d = createDecision(title);
        saveDecision(d);
        openDecision(d.id);
      }}
      onOpen={openDecision}
      onDelete={deleteDecision}
      onSample={() => {
        const d = SAMPLE_DECISION();
        saveDecision(d);
        openDecision(d.id);
      }}
    />
  );
}
