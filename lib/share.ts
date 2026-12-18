import { MAX_SCORE, MAX_WEIGHT, MIN_SCORE, MIN_WEIGHT, createDecision, newId, scoreKey, type Decision } from "./decision";

// A shared link carries the whole decision in the URL hash, so nothing is uploaded anywhere.
// Names and numbers only, positional, to keep links short.
type Packed = { t: string; o: string[]; c: string[]; w: (number | null)[]; s: (number | null)[][] };

const toBase64Url = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (encoded: string) => {
  const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
};

export function shareUrl(d: Decision) {
  const packed: Packed = {
    t: d.title,
    o: d.options.map((o) => o.name),
    c: d.criteria.map((c) => c.name),
    w: d.criteria.map((c) => d.weights[c.id] ?? null),
    s: d.options.map((o) => d.criteria.map((c) => d.scores[scoreKey(o.id, c.id)] ?? null)),
  };
  return `${window.location.origin}${window.location.pathname}#d=${toBase64Url(JSON.stringify(packed))}`;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// Returns a fresh copy (new ids) so opening a link never overwrites one of your own decisions
export function decisionFromHash(hash: string): Decision | null {
  const match = hash.match(/^#d=([A-Za-z0-9_-]+)$/);
  if (!match) return null;
  try {
    const p = JSON.parse(fromBase64Url(match[1])) as Packed;
    if (typeof p.t !== "string" || !Array.isArray(p.o) || !Array.isArray(p.c)) return null;
    const d = createDecision(p.t.slice(0, 200));
    d.options = p.o.slice(0, 50).map((name) => ({ id: newId(), name: String(name).slice(0, 200) }));
    d.criteria = p.c.slice(0, 50).map((name) => ({ id: newId(), name: String(name).slice(0, 200) }));
    d.criteria.forEach((c, ci) => {
      const w = p.w?.[ci];
      if (isNum(w)) d.weights[c.id] = Math.max(MIN_WEIGHT, Math.min(MAX_WEIGHT, Math.round(w)));
    });
    d.options.forEach((o, oi) =>
      d.criteria.forEach((c, ci) => {
        const s = p.s?.[oi]?.[ci];
        if (isNum(s)) d.scores[scoreKey(o.id, c.id)] = Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(s)));
      })
    );
    d.step = "results";
    return d;
  } catch {
    return null;
  }
}
