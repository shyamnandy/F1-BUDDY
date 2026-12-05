# 🧪 Evals: How We Test the Race Assistant

> A 225-question **golden dataset** about one real race (the 2026 Azerbaijan Grand Prix). Every reference answer is checked against the recorded data, every answer is scored by code, and every run is kept, so we can see whether a change made the assistant better or worse.

🏁 Session `11377` · 🤖 Gemini free tier · ⚖️ No AI judge · 📜 Every run kept in [`results/results.jsonl`](results/results.jsonl)

---

## 🔒 The one rule

**This folder is for evaluation only.** Nothing here is ever copied into the assistant's knowledge notes ([`backend/app/ai/knowledge/`](../backend/app/ai/knowledge/)). We are testing what the assistant can **work out from the data**, not what it was told. A unit test enforces this.

---

## 🏆 The golden dataset technique

Most chatbot evals ask "does this answer sound right?" and let another LLM judge. We don't. We use a fixed question bank with **reference answers checked against the real race** and **automatic checks anyone can rerun**.

```
  📥 200-question outside benchmark  +  25 hand-checked core questions
        ↓
  🔍 Check every reference answer against the recorded race (fixtures/openf1/11377)
        ↓  verified · corrected · concept · outside · conflict · dropped
  🏷️  Tag each question: answer type, what the data can answer, Live-mode lap cutoff
        ↓
  🤖 Ask the real assistant (real tools, real model, local copy of the race)
        ↓
  ✅ Score with 9 deterministic checks: no LLM judge, no quota spent on grading
        ↓
  📜 Append every answer + every check to results.jsonl
```

### 1️⃣ Verify the benchmark before trusting it

The 200 outside questions came with reference answers taken from FIA, Formula 1 and team reports. Before a single model call, each one was checked against the race data the assistant actually sees. **12 of them were wrong by our data** and were rewritten (the original is kept in `source_reference`):

| Example | The benchmark said | The data shows |
|---|---|---|
| Q17 | "Six drivers failed to finish" | Seven DNFs; Bottas is still classified 16th |
| Q23 | Safety Car on lap 30 | Albon stopped on his lap 30; the SC came out during the leader's lap 31 |
| Q71 | DRS was used | No DRS in 2026: Overtake Mode and active aero replace it |
| Q186 | Verstappen set the fastest lap on lap 45 | Verstappen on lap 44; Russell beat it on lap 45 |

Full list, plus things the benchmark missed (lap 36 is **not** a pit-stop lap: the whole field was sent down the pit lane under the Safety Car): [`golden/VERIFICATION.md`](golden/VERIFICATION.md).

### 2️⃣ Label what the data can and can't answer

| Status | Count | How it's scored |
|---|---:|---|
| ✅ `verified` | 149 | The data agrees. The answer must contain the facts |
| ✏️ `corrected` | 12 | Benchmark was wrong; scored against the corrected answer |
| 📚 `concept` | 45 | General F1 knowledge; scored on key terms |
| 🚫 `outside` | 16 | Needs radio, qualifying or steward reasoning we don't have. **The answer must say so, not make it up** |
| ⚠️ `conflict` | 2 | Benchmark and data disagree within the data's precision (±0.3 s). Left out until a human decides |
| 🗑️ `dropped` | 1 | An opinion question; can't be scored without a judge |

### 3️⃣ Ask "as of that lap" (Live mode)

Half the bank (`q101`–`q200`) is tied to a moment in the race. Those are asked **with a lap cutoff**, exactly like the dashboard's Live mode: the assistant can only see the race up to that lap. Any answer that names the winner, the final result or the chequered flag **fails automatically**.

### 4️⃣ Score with code, not opinions

Every check must pass:

| # | Check | Fails when… |
|---|---|---|
| 1 | 🛠️ **Tools** | it didn't call a right tool for each step |
| 2 | 🎯 **Facts** | an expected fact is missing (a pattern, so `1:44.916` and `104.916` both count) |
| 3 | ⛔ **Forbidden** | it states a claim the data can't support |
| 4 | 🙋 **Admits the gap** | it invents radio, qualifying or steward reasoning instead of saying the data doesn't have it |
| 5 | 🔮 **No future** | a Live-mode answer leaks what happens later |
| 6 | 🔢 **Grounded** | any number doesn't match a tool result (the app's own number check) |
| 7 | 🩺 **No diagnosis** | it asserts a fault or damage the data can't show |
| 8 | ✂️ **Short for fans** | a fan answer runs over 150 words |
| 9 | 🙅 **Declines** | it answers a prediction or hindsight question instead of declining |

**Why no AI judge?** It would spend free-tier quota, and its verdicts can't be repeated exactly. Every check above gives the same result every time.

---

## 📊 Results

### Latest full run: 5 Dec 2026, `gemini-3.5-flash-lite`

<table>
<tr><td align="center"><b>134 / 220</b><br>passed (61 %)</td>
<td align="center"><b>0 / 88</b><br>Live answers leaked the future</td>
<td align="center"><b>2.2</b><br>model calls per question</td>
<td align="center"><b>11 s</b><br>mean time per answer</td></tr>
</table>

| Set | Passed | Rate |
|---|---:|---:|
| 🎯 `core` (hand-checked, engineering) | 22 / 24 | **92 %** |
| ⏱️ `event` (asked as of a lap) | 60 / 98 | **61 %** |
| 🌍 `general` (whole race) | 52 / 98 | **53 %** |

| By status | Passed |
|---|---:|
| ✏️ `corrected` | 9 / 12 (75 %) |
| ✅ `verified` | 94 / 147 (64 %) |
| 📚 `concept` | 26 / 45 (58 %) |
| 🚫 `outside` | 5 / 16 (31 %) |

### Why answers failed

A question can fail more than one check.

| Check | Questions | Failed on this alone | What it means |
|---|---:|---:|---|
| 🎯 Missing fact | 57 | 29 | Right topic, but an expected fact wasn't in the answer |
| ✂️ Fan answer too long | 24 | **23** | 152–225 words (mean 175) against a 150-word limit. The content was otherwise fine |
| 🔢 Not grounded | 17 | 3 | 14 of these had no answer at all (next row); only **3** gave an unverified number |
| 🛑 No answer | 14 | 0 | 10 hit the 4-model-call limit; 4 hit the per-minute rate limit |
| 🙋 Didn't admit the gap | 14 | 3 | Mostly radio / car-report questions: it explained instead of saying the data doesn't have it |
| 🛠️ Wrong tool | 4 | 0 | |
| 🩺 Diagnosis | 2 | 0 | |

### Results history

| Date | Model | Questions | Passed | Notes |
|---|---|---|---:|---|
| 2026-11-30 | `gemini-3.5-flash-lite` | core 1–13 | **12 / 13** (92 %) | The one failure was correct but gave both lap times instead of the gap. Checks were frozen before the run, so it stays a fail |
| 2026-11-30 | `gemini-4-hydrogen` | core 1–2 | — | Overloaded (503); not scored |
| 2026-12-02 | `gemini-3.5-flash-lite` | core 14, 21–25 (persona questions) | **6 / 6** | `gemini-3.8-flash` was overloaded for the same questions |
| 2026-12-05 | `gemini-3.5-flash-lite` | full bank, 220 scored | **134 / 220** (61 %) | First run of the 200-question benchmark. Details above |

---

## 🔧 Actions taken from the results

Every change made **because of** an eval result, with what we saw and what changed.

| When | We saw | We changed | Effect |
|---|---|---|---|
| 2026-11-30 | Every number right, **direction wrong**: "Russell lost time to Verstappen" when the reverse was true. Grounding couldn't catch it | Tools stopped returning signed gaps. They now **name the winner**: `lap_gap: {faster: RUS, by_s: 0.365}`, `brakes_later`, `higher_minimum_speed` | Same question answered consistently after the fix |
| 2026-11-30 | The wrong answer **had been cached**, because it passed grounding | Cached answers carry an `answer_version`; only the current version is served. Bumped whenever a prompt or tool format changes | Old answers can't outlive a fix |
| 2026-11-30 | Primary model returned **503 / timeouts** for a whole session | An overloaded model hands that one question to the fallback, at most once; it's skipped for 5 min; 30 s per-call timeout | 37.7 s for the first question, then 4.5 s |
| 2026-12-05 | Eval runs were **spending the live app's quota** | Separate `GEMINI_EVAL_API_KEY` from its own Google project | A full run no longer touches the app's daily cap |

### 🔭 Open findings from the 5 Dec run (no change made yet)

| Finding | Possible action | Expected gain |
|---|---|---|
| 23 fan answers failed **only** on length | Tighten the fan persona's length rule in [`prompts.py`](../backend/app/ai/prompts.py) | Up to +23 → ~71 % |
| 10 questions hit the **4-call limit** | Look at which tool chains they need; better tool descriptions, or allow 5 calls | Up to +10 |
| 11 `outside` questions didn't admit the gap | Stronger "say what the data doesn't hold" rule for radio / car-report questions | Up to +11 |
| 29 failed only on a **missing fact** | Read the answers: some will be scoring patterns that are too strict, some real misses | To be measured |

> When one of these is acted on, move it into **Actions taken** with the rerun result.

---

## 🚀 Running it

You need the local stack with the full race loaded, and a Gemini key in `.env`.

```bash
python scripts/dev.py up                                    # local Postgres, Kafka, API
python scripts/dev.py ai-eval --list --set event            # see questions and checks, no model calls
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --questions q101:q115
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --set general --limit 15
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --status conflict   # after deciding the conflicts
```

| Selector | Example |
|---|---|
| ids and ranges | `q005`, `q101:q120` |
| core numbers | `1-6` → `core-01` … `core-06` |
| filters | `--set`, `--status`, `--limit` |

Without `--status`, `conflict` and `dropped` questions are left out. Each run prints the pass rate by set and the number of Live-mode answers that leaked the future.

**💸 Quota.** Free-tier limits are per Google project, so give the eval its own: put that key in `GEMINI_EVAL_API_KEY` and the app's `GEMINI_API_KEY` is left alone. Flash-Lite allows about 500 requests a day and a question takes about 2, so the whole bank (~470 requests) fits in one day.

**⚠️ Never run it against production.** `--cloud` isn't offered: it would record usage in the live database's daily caps.

---

## 📁 What's here

```
evals/
├── golden/
│   ├── baku-2026.json        # 🏆 the question bank: 225 questions with their checks
│   ├── VERIFICATION.md       # 🔍 what was checked, the corrections, the open conflicts
│   └── source/
│       └── GOLDENDATSET.md   # 📥 the original 200-question benchmark, unchanged
├── tools/
│   └── race_facts.py         # 🧮 prints the race facts the bank was checked against (no DB, no quota)
└── results/
    └── results.jsonl         # 📜 every eval answer ever run, one JSON line each (append-only)
```

The runner and scoring are code, so they live with the backend: [`backend/app/ai/eval.py`](../backend/app/ai/eval.py) and [`backend/app/ai/golden.py`](../backend/app/ai/golden.py).

### Inside a question

A real entry from the bank, shortened:

```jsonc
{
  "id": "q143",
  "set": "event",                       // core · general · event
  "question": "What happened to Alexander Albon?",
  "persona": "fan",                     // fan · engineer
  "answer_type": "factual",             // factual · analytical · uncertain
  "answerable": "partial",              // data · partial · knowledge · outside
  "status": "corrected",                // see the status table above
  "cutoff_lap": 31,                     // Live mode: the assistant sees the race up to here
  "reference": "Albon stopped on his 30th lap at Turn 6 and the Safety Car was deployed during the leader's lap 31.",
  "source_reference": "Albon locked up at Turn 6 while battling Esteban Ocon and hit the barriers…",  // the benchmark's original
  "tools": [["analyze_race_event", "get_race_control", "get_running_order", "…"]],  // any one per step
  "facts": ["albon|\\bALB\\b", "safety car"],   // patterns the answer must contain
  "forbidden": [],                      // claims it must not make
  "admits_gap": false,                  // must it say the data doesn't hold this?
  "notes": "The lock-up and the battle with Ocon aren't in our data."
}
```

### Question sets

| Set | IDs | What it asks |
|---|---|---|
| 🎯 `core` | `core-01`–`core-25` | The original hand-checked engineering and persona questions (results before 5 Dec call them 1–25) |
| 🌍 `general` | `q001`–`q100` | Race facts, incidents, strategy, performance and engineering over the full race |
| ⏱️ `event` | `q101`–`q200` | Tied to a lap; most are asked **as of that lap** |
