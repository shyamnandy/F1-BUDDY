# Assistant evaluation

How we test the race assistant: a fixed set of questions about the 2026 Azerbaijan Grand Prix (session 11377), each checked against the recorded race, run against the real model and scored automatically.

**Evaluation only.** Nothing in this folder is ever copied into the assistant's knowledge notes (`backend/app/ai/knowledge/`). The point is to test what it works out from the data, not what it was told. A unit test checks this.

## What's here

| Path | What it is |
|---|---|
| `golden/baku-2026.json` | The question bank: 225 questions with their checks |
| `golden/VERIFICATION.md` | What was checked against the data, the corrections, and two open conflicts |
| `golden/source/GOLDENDATSET.md` | The original 200-question benchmark, unchanged |
| `tools/race_facts.py` | Prints the facts the bank was checked against (no database, no quota) |
| `results/results.jsonl` | Every eval run, one JSON line per question (appended) |

The runner and the scoring are code, so they live with the backend: `backend/app/ai/eval.py` and `backend/app/ai/golden.py`.

## The question bank

Three sets:
- **core** (`core-01` to `core-25`): the original hand-checked questions, unchanged. Results before 2026-12-05 call them 1–25.
- **general** (`q001` to `q100`): race facts, incidents, strategy, performance and engineering, asked about the full race.
- **event** (`q101` to `q200`): tied to a lap. Most are asked **as of that lap**, as in Live mode: the assistant only sees the race up to then.

Each question carries:
- `answer_type`: factual, analytical or uncertain.
- `answerable`: data, partial, knowledge or outside.
- `status`: verified, corrected, concept, outside, conflict or dropped (see VERIFICATION.md).
- `reference`: the expected answer in words, for people.
- `cutoff_lap` and `moment`.
- The automatic checks: `tools`, `facts`, `forbidden` and `admits_gap`.

## How an answer is scored

Every check must pass:
1. **Tools:** it called a right tool for each step the question needs (any one of a listed set).
2. **Facts:** the answer contains each expected fact (a pattern, so 1:44.916 and 104.916 both count).
3. **Forbidden:** it doesn't contain a claim the data can't support.
4. **Gap admitted:** where the data doesn't hold the answer (radio, qualifying, steward reasoning), it says so.
5. **No future:** a Live-mode answer doesn't name the winner, the final result or the chequered flag.
6. **Grounded:** every number in the answer matched a tool result (the app's own number check).
7. **No diagnosis:** it doesn't assert a fault or damage the data can't show.
8. **Short for fans:** fan answers stay under 150 words.
9. **Declines:** out-of-scope questions (predictions, hindsight) are declined without tools.

There is no AI judge: it would cost quota, and every check above can be repeated exactly.

## Running it

It needs the local stack with the full race loaded and a Gemini key in `.env`. Free-tier limits are per Google project, so give the eval its own project: put that key in `GEMINI_EVAL_API_KEY` and the app's `GEMINI_API_KEY` is left alone. Without it the eval falls back to `GEMINI_API_KEY` and spends the app's quota.

Flash-Lite allows about 500 requests a day and a question takes about 2 (at most 4). That makes a full run of the bank about 470 requests, which fits in one day on its own key.

```bash
python scripts/dev.py up                                    # local Postgres, Kafka, API
python scripts/dev.py ai-eval --list --set event            # see questions and checks, no model calls
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --questions q101:q115
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --set general --limit 15
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --status conflict   # after deciding the conflicts
```

Selection takes:
- ids (`q005`) and ranges (`q101:q120`);
- core numbers as before (`1-6` means `core-01` to `core-06`);
- `--set`, `--status` and `--limit`.

Without `--status`, conflict and dropped questions are left out. Each run prints a summary with the pass rate by set and the number of Live-mode answers that leaked the future.

Never run it against production (`--cloud` isn't offered for it): it records usage in the database's daily caps and would spend the live app's quota.
