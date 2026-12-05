# Golden evaluation dataset: design

Approved in conversation on 2026-12-05 ("go ahead"). Small project: improve the existing eval, don't replace it.

## Why

The assistant is the project's selling point. The existing eval (`backend/app/ai/golden.py`, `eval.py`) has 25 hand-checked questions and has been run once on Flash-Lite (18 of 19 answered passed). The user supplied a 200-question benchmark for the 2026 Azerbaijan GP (`GOLDENDATSET.md`, written with outside help). It adds breadth, lap-by-lap questions for Live mode, and the split between fact, explanation and uncertainty. It is unverified, and it contradicts itself and our data in places.

## Goals

- One question bank: the 25 existing questions (`core`) plus the 200 (`general` Q1–100, `event` Q101–200), stored as data, not code.
- Every question carries the metadata the source asks for: answer type (factual, analytical, uncertain), mode and lap cutoff, sources, and a verification status.
- Every factual reference answer is checked against the recorded race (`fixtures/openf1/11377`, the same OpenF1 data that is in the database). Corrections and conflicts are written down.
- The runner asks event questions as of their lap (Live mode) and fails any answer that leaks what happens later.
- Questions that need sources we don't have (team radio, steward reasoning, qualifying, team reports) are scored on admitting the gap, not on knowing the answer.

## Non-goals

- No AI judge: it costs quota. Scoring stays deterministic: tools, regex facts, forbidden patterns, grounding, no diagnosis.
- The dataset never goes into the assistant's knowledge notes (`backend/app/ai/knowledge/`).
- No production database access; verification uses the recorded fixtures.

## Approaches considered

1. **Replace** the eval with a new harness built around the 200 questions. Rejected: the current runner and checks work and have results; a rewrite risks both for no gain.
2. **Keep two separate evals** (old Python list, new JSON). Rejected: two runners, two formats, two summaries.
3. **Improve (chosen):** one JSON bank in `evals/golden/`, loaded by the existing `golden.py`; the existing 25 become the `core` set unchanged; the scorer gains forbidden patterns, a gap-admission check and an automatic future-leak check; the runner gains Live-mode cutoffs and selection by set and status.

## Layout

```
evals/
  README.md                 what is here and how to run it
  golden/
    baku-2026.json          the question bank (core + general + event)
    VERIFICATION.md         what was checked against the data, corrections, open conflicts
    source/GOLDENDATSET.md  the user's original file, unchanged
  tools/race_facts.py       prints the facts used for verification, from the fixtures
  results/results.jsonl     eval output (moved from docs/ai-eval/)
```

## Statuses

`verified` (data agrees), `corrected` (reference rewritten to match the data), `concept` (general F1 knowledge, scored on key terms), `outside` (needs a source we don't have: must admit the gap), `conflict` (dataset and data disagree within the data's precision; skipped until the user decides), `dropped` (not scoreable). Runs include everything except `conflict` and `dropped` unless asked.

## Builder's calls (made, not asked)

- Persona: fan for general and event questions, engineer for engineering and core questions as before.
- Live cutoff: the lap of the event, moved later where the data only records it later (for example Stroll's retirement shows from lap 8, a steward note from the lap it was issued).
- Position facts come from summed lap times (as the running-order tool does), which are good to about ±0.3 s; claims closer than that are `conflict`, not `corrected`.
- Run in batches of 10–20 to stay inside the free Gemini quota.
