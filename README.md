# Deecide

"ดี Dee" means good in Thai. Deecide turns a hard choice into a weighted decision matrix, one small question at a time.

## How it works

1. **Options**: what you're choosing between (2 or more).
2. **Criteria**: what matters when choosing. Rename, reorder or remove at any time; answers are kept.
3. **Weigh**: how much each criterion matters, from Not important (ignored) to Critical. Asked before scoring so the weights reflect your priorities, not your favourite.
4. **Score**: each criterion on its own card with every option side by side, from −2 (very bad) to +2 (great).
5. **Results**: a 0–100 fit score per option, the margin, why the winner wins, the smallest importance change that would flip the result, a gut check, and a breakdown where importance can be changed live.

Decisions are saved automatically in the browser (`localStorage`) and listed on the home screen. "Share these results" puts the whole decision in the link's `#hash`, so nothing is uploaded; opening a link creates a copy.

## Code map

- `lib/decision.ts`: data model, scales, step rules
- `lib/results.ts`: fit score, ranking, reasons, flip analysis
- `lib/store.ts`: local persistence
- `lib/share.ts`: share-link encoding
- `components/decision/DecisionFlow.tsx`: step screens and edits
- `components/decision/HomeScreen.tsx`: start screen and saved decisions

## Develop

```bash
npm install
npm run dev
```
