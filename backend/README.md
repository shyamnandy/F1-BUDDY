# ⚙️ Backend

> **The brain of the platform.** One Python codebase that runs three things: the **Kafka consumer** that stores the race, the **FastAPI** server that serves it, and the **AI assistant** that explains it. Underneath are a deterministic analytics engine and anomaly detector. The numbers always come from here, never from an LLM.

🐍 Python 3.12 · ⚡ FastAPI · 📨 confluent-kafka · 🐘 psycopg 3 (plain SQL, no ORM) · 🧮 numpy · 🤖 google-genai · ✅ Pydantic v2 at every boundary

---

## 🧭 At a glance

```
  📨 Kafka ──→ 🔄 consumer ──→ 🐘 Postgres ──→ 📐 analytics ─┬─→ ⚡ API ──→ 🖥️ dashboard
                    │                         🚨 anomalies ─┤
                    └──→ ☠️ f1.dlq                          └─→ 🤖 AI assistant ⇄ Gemini
```

| Process | Command | What it does |
|---|---|---|
| 🔄 **Consumer** | `python -m app.kafka.consumer_worker` | Reads `f1.telemetry.raw` + `f1.session.reference`, validates, writes to Postgres |
| ⚡ **API** | `uvicorn app.main:app --workers 1` | Sessions, laps, telemetry, analytics, anomalies, race state, the assistant, admin |
| 🗺️ Corners | `python -m app.analytics.corners --session <key>` | Loads turn numbers for the circuit (fetches circuit data) |
| 🚨 Anomalies | `python -m app.anomaly_detection.run --session <key>` | Runs detection for a session and prints what it found |
| 🔑 Password | `python -m app.auth.passwords` | Prints an Argon2id hash for `ADMIN_PASSWORD_HASH` |
| 🧪 Eval | `python -m app.ai.eval --model <m> --questions q101:q110` | Golden-question eval ([evals/](../evals/README.md)), uses quota |
| 💬 Examples | `python -m app.ai.examples --session <key> [--persona fan\|engineer]` | Saves verified answers for the example questions |
| 🗃️ Migrate | `python -m app.database.migrate` | Applies `migrations/NNNN_*.sql` in order, once each |

In practice you run these through [`scripts/dev.py`](../scripts/README.md). On Render the consumer, the producer and the API share one container ([deploy/](../deploy/README.md)); in Docker Compose they're separate services.

---

## 📁 What's inside

```
backend/
├── app/
│   ├── main.py                # FastAPI app, routers, CORS
│   ├── kafka/                 # 🔄 consumer_worker, message_handler, dlq, heartbeat
│   ├── schemas/               # ✅ Pydantic models: event envelope, API, analytics, AI
│   ├── repositories/          # 🐘 SQL: ingest (bulk writes), reads, anomalies, producer control
│   ├── services/              # race-state and analytics services, per-session cache
│   ├── controllers/           # ⚡ routes: sessions, telemetry, analytics, anomalies, ai, auth, admin, replay, health
│   ├── analytics/             # 📐 laps, distance, comparison, pace, sectors, race state/story/progress, takeaways
│   ├── anomaly_detection/     # 🚨 methods (robust z), detector, run CLI
│   ├── ai/                    # 🤖 the assistant
│   │   ├── agent_loop.py      #    manual tool loop (≤ 4 model calls)
│   │   ├── llm_client.py      #    Gemini adapter: fallback, overload memory, timeouts
│   │   ├── tools/             #    the 15 tools
│   │   ├── grounding.py       #    every number must match a tool value
│   │   ├── knowledge/         #    9 curated notes (tyres, race control, 2026 rules…)
│   │   ├── prompts.py         #    shared rules + Fan / Engineer personas, ANSWER_VERSION
│   │   ├── quota.py           #    per-model daily caps (Pacific day)
│   │   ├── streaming.py       #    server-sent events
│   │   └── eval.py, golden.py #    🧪 golden eval runner and scoring
│   ├── auth/                  # 🔐 Argon2id, JWT, login rate limiter
│   └── utils/                 # client IP, errors, logging
├── migrations/                # 🗃️ 0001_initial … 0009_ai_trace (plain SQL)
└── tests/
    ├── unit/                  # no database, no Kafka
    └── integration/           # real Postgres + Kafka, plus a synthetic race with known anomalies
```

---

## 🔄 The consumer

```
  📥 poll ≤ 500 messages or 1 s
        ↓
  ✅ validate each against the event envelope  ──✗──→  ☠️ f1.dlq (+ error_type, error_message, source offset)
        ↓
  🐘 ONE transaction: parent stubs → bulk insert telemetry (ON CONFLICT DO NOTHING)
                      → upsert reference rows → replay_progress counters
        ↓
  ⏳ wait for Kafka to confirm any dead letters
        ↓
  ✔️ commit offsets synchronously   (never before the database commit)
```

**🔁 At-least-once delivery, idempotent persistence.** Redelivery and repeated replays never create duplicate rows, and tests prove it, including a crash between the database commit and the offset commit. We don't call it exactly-once.

| When this goes wrong… | …it does this |
|---|---|
| 🧱 A row the database rejects | Splits the batch in halves until that row is isolated, sends it to the DLQ, stores the rest |
| 🔌 Connection problems | Retries the whole batch up to 5×, waiting up to 30 s; then exits non-zero so it's restarted and the batch redelivered |
| 🐛 Any other database error | Treated as a bug: exits rather than sending the whole stream to the DLQ |

💓 Every 10 s it writes a heartbeat to `consumer_status`: last poll, last commit, broker connected, totals and lag per partition.

---

## 📐 Analytics

Deterministic Python + numpy in [`app/analytics/`](app/analytics/).

| Endpoint | Returns |
|---|---|
| `GET /api/sessions/{key}/laps` | Every lap with `clean`, `reasons`, `flags`, telemetry completeness |
| `GET /api/analytics/lap-analysis` | One lap: braking zones (with turn numbers), throttle, gears, RPM, conditions, stint consistency and degradation |
| `GET /api/analytics/driver-comparison` | Two laps aligned by distance: delta curve, time per segment, per-zone braking, sector deltas |
| `GET /api/analytics/race-events` | Each SC / VSC / red flag: pace before and after per driver, stops made during it |
| `GET /api/sessions/{key}/state?lap=` | The race at a lap (or replay instant): order, gaps, tyres, track status, weather |
| `GET /api/sessions/{key}/race-progress` · `/sectors` · `/story` · `/takeaways` · `/pace` · `/results` | Fan and Engineer overview data |

🧹 **A lap isn't "clean" if it's** `lap_1`, `pit_out_lap`, `in_lap`, under `race_period:SC|VSC|RED`, has `no_lap_time`, or is `telemetry_incomplete`. Clean laps slower than 107 % of the driver's median are flagged, not excluded.

<details>
<summary>📖 <b>Comparison modes, caveats and race-state rules</b></summary>

**Comparison modes:**
- `fastest_clean` (default): each driver's fastest clean lap.
- `same_lap` (`laps=28`): the same lap number for both.
- `median_clean` (`laps=20-40`): each driver's lap closest to their median clean lap in that range.

**Caveats** are listed with every lap-level result. Car data is sampled at about 3.7 Hz (20–25 m resolution), brake is on/off only, there's no fuel data, distance comes from integrated speed, and traffic is unknown. Comparisons add case-specific caveats: different compounds or tyre ages, a recent Safety Car, a lap that isn't clean.

**Race state** ([app/analytics/race_state.py](app/analytics/race_state.py)): `lap`, `total_laps`, `moment`, `race_time_s`, `track_status` (GREEN, SC, VSC, RED or CHEQUERED, with the latest race-control message other than a blue flag), the weather at that moment, the fastest lap so far, and the `order`: per car its position, laps completed, `behind_leader_s`, `laps_behind`, `behind_car_ahead_s`, tyre compound and age, stops and `retired`. `provenance` says where each part comes from.
- **The order comes from summed lap times,** so it leaves out penalties; the official classification is `GET /api/sessions/{key}/results`. A lap without `lap_duration` is timed from the next lap's start.
- **Not every new stint is a stop:** the same compound with the tyre age running on is the same set. OpenF1 starts a stint when the field drives through the pit lane under a Safety Car.
- **Retired** only when a car is behind on laps and its result says DNF, DNS or DSQ (or, with no result, its last lap was never finished).
- **Errors:** before the first lap is complete, 200 with lap 0 and an empty order. `lap` and `at` together, a lap past the end, or an `at` without a timezone: 422.

**Fan Overview endpoints** read stored laps, stints, race control and results (no telemetry reads):
- `race-progress`: per car and lap, the position and `behind_leader_s` (or `laps_behind`), tyre stints, the official final position and status.
- `sectors`: per car the best and median of sectors 1–3 over its representative laps, plus top speed, and the field's best per sector.
- `story`: the key moments by lap, each with its cars and provenance; the finish reads "Chequered flag" until the official result exists.
- `takeaways?persona=fan|engineer`: a few sentences, each with evidence (a lap and cars) and provenance.

`GET /api/sessions/{key}` also lists the race `periods` (SC, VSC, red flag, by lap) that the lap slider shades. Most endpoints accept `up_to_lap` for Live mode.

</details>

---

## 🚨 Anomaly detection

Deterministic statistics, no LLM ([`app/anomaly_detection/`](app/anomaly_detection/)). Each lap is compared with **the same driver's own clean laps**. A driver needs ≥ 5 clean laps for a baseline; drivers with fewer are listed as *skipped*, so "no anomalies" and "not analysed" are never confused.

📏 **Robust z = 0.6745 × (x − median) / MAD.** If the MAD is 0, the mean absolute deviation is used instead; if that's 0 too, nothing is flagged.

| Type | Compared with | Flagged when |
|---|---|---|
| ⏱️ `lap_time_outlier` | The driver's clean lap times | \|z\| > 3.5 |
| 🐢 `speed_deficit` | Median speed at each 10 m of the lap | z > 3.5 for ≥ 100 m (MAD floored at 1 km/h) |
| 🛑 `braking_onset_shift` | Median brake onset for that zone | \|z\| > 3.5 **and** shift > sampling resolution (~22 m) |
| 🔩 `rpm_per_gear` | RPM in that gear, off the brake | \|z\| > 5 for ≥ 3 consecutive samples (braking ignored: OpenF1's gear lags downshifts) |
| 🦶 `throttle_irregularity` | Lift-and-reapply events per lap | z > 3.5, scale floored at one event (≥ 4 more than usual) |

🎚️ **Severity** on \|z\|: < 5 low · 5–8 medium · > 8 high. Placeholder samples (brake/throttle `104`, `n_gear > 8`) are missing data, never anomalies. Explanations say "Unusual…", never "fault" or "failure".

🏁 **On the full 2026 Azerbaijan GP:** 189 findings in 785 clean laps, in 10.6 s on a laptop, nine checked by hand against raw telemetry ([verification-notes §10](../docs/verification-notes.md)).

<details>
<summary>📖 <b>Runs, stored context and endpoints</b></summary>

Each anomaly stores its lap, time and distance range, observed value and baseline, z, severity, method and version, and context: tyre compound and age, track temperature, lap flags, zone, where on the lap, the threshold, the lap's race situation (lap 2, the first lap after an SC/VSC/red flag, the driver's final lap), and for distance-based types the lap's speed against the median around it.

**Runs** are recorded in `anomaly_runs` (RUNNING → COMPLETED or FAILED). A completed run replaces the session's results for the same method version in one transaction; a failed run leaves the previous results in place. Only one run per session can be RUNNING (unique index); one still RUNNING after 30 min counts as interrupted. Anomaly IDs are stable across runs of the same method version.

| Endpoint | What it does |
|---|---|
| `GET /api/anomalies?session_key=&driver_number=&lap_number=&anomaly_type=&severity=&order=time\|severity&limit=&offset=` | Latest results, plus `latest_run` and `last_completed_run`. `anomaly_type` and `severity` can repeat |
| `GET /api/anomalies/{anomaly_id}` | One anomaly, with the speed segment for the detail view |
| `POST /api/admin/anomalies/run` `{session_key}` | Admin. Starts a run: 202 `{detection_run_id}`, 404 unknown session, 409 if one is running |

The synthetic race in [tests/integration/synthetic_race.py](tests/integration/synthetic_race.py) plants one known change per method on known laps. The tests check each is found on its lap, and that unchanged laps, placeholders and excluded pit laps give nothing.

</details>

---

## 🤖 AI assistant

`POST /api/ai/query` (or `/query/stream` for server-sent events) answers one question about one session **from tool results**. Code: [`app/ai/`](app/ai/).

```
  ❓ {session_key, question, persona, page, at_lap, cutoff_lap, drivers, history}
        ↓
  🧠 Gemini chooses tools  ─→  🛠️ run in parallel  ─→  ✍️ answer        (≤ 4 model calls, usually 2)
        ↓
  🔢 grounding check  ──✗──→  regenerate once  ──✗──→  return with verified: false
        ↓
  💾 cache (verified only, 7 days)  ·  📝 ai_query_log with full trace
```

### 🛠️ The 15 tools

| Group | Tools |
|---|---|
| 🏁 Race | `get_running_order` · `get_race_result` · `get_race_control` · `analyze_race_event` |
| ⏱️ Laps | `get_lap_times` · `compare_drivers` · `analyze_lap` · `get_sector_benchmark` |
| 📈 Telemetry | `analyze_speed` · `analyze_braking` · `analyze_throttle` · `analyze_rpm` |
| 🗺️ Circuit & findings | `get_circuit_profile` · `get_anomalies` |
| 📚 Knowledge | `lookup_knowledge`: 9 curated notes, context only, never evidence |

- The **session comes from the request**, never from the model. Drivers can be numbers, acronyms or names; an ambiguous one makes the model ask.
- Each result is compact (< ~2k tokens) and carries `evidence`, `limitations` and `data_used`.
- **No signs to interpret:** comparisons name who's ahead (`lap_gap: {faster, by_s}`, `time_gained` per driver, `brakes_later` per zone). A model once reversed a signed delta.

### 🎭 Personas and context

- `persona`: `fan` (default) or `engineer`. Shared rules, then that persona's answer style ([`prompts.py`](app/ai/prompts.py)).
- `page` + `at_lap` become one context line: *"The user is on the Overview page, looking at the race at lap 30 of 51."*
- **Knowledge** ([`knowledge/`](app/ai/knowledge/)): tyres, race control, vehicle dynamics, weather and track, pit strategy, 2026 regulations, classification and penalties, data limitations, and a fan glossary. Each lists its sources and review date and holds no numbers except years.

### 🔢 Grounding

Every number in an answer must match a tool or context value within rounding (`1:47.370` counts as 107.370 s; 65 % matches 0.652). Lap, car, turn, zone and gear numbers are identifiers, not claims.

<details>
<summary>📖 <b>Gemini, quota, abuse controls, cache and examples</b></summary>

**Gemini through google-genai's Interactions API:**
- **Stateless** (`store=false`): history stays on our side; the model's steps (including thought signatures) are sent back unchanged.
- **No hidden retries:** the SDK's own retries are off.

**Quota** (per Pacific day in `ai_usage`, because Google resets at midnight Pacific):
- **Model switching:** the primary (`GEMINI_MODEL`) while under `AI_PRIMARY_DAILY_REQUEST_CAP`, then the fallback.
- **Per-minute 429:** waits once (≤ 20 s).
- **Overload:** a 503 or 30 s timeout hands the question to the other model once, and that model is skipped for 5 min.
- **Daily 429:** marks the model used up and restarts on the fallback (signatures belong to one model).
- **Both used up:** 429 "AI quota reached for today…".

**Abuse controls:** 5 questions an hour per client IP, ≤ 500 characters; every question logged in `ai_query_log` with an HMAC of the IP, never the IP itself.

**Answer cache:** the same normalised question, session, drivers and laps returns the stored answer for 7 days, marked `cached`. No quota, no hourly question. Only verified answers of the current `ANSWER_VERSION` are cached; bump it when the prompt or a tool's format changes.

**Without `GEMINI_API_KEY`:** only cached answers are served; new questions get 503. Tests use a scripted model and never read the key.

**Example questions:** `GET /api/ai/examples?session_key=&persona=` lists each persona's examples with their latest verified answer (or `saved: null`). `python scripts/dev.py ai-examples --session 11377 [--persona fan|engineer]` fills in the missing ones on the fallback model, 13 s apart, and stops when the day's quota runs out.

**Trace:** every answer carries a `trace` (`timeline` of timed steps, `context`, `follow_ups`, `card`, `run_ms`), stored in `ai_query_log.trace` and shown in the UI as *Behind this answer*.

</details>

### 🧪 Evaluation

225 golden questions, scored by code, with no AI judge. **Latest: 134 / 220 (61 %), zero Live-mode spoilers.** See [evals/README.md](../evals/README.md).

---

## 🔐 Admin access

| | |
|---|---|
| 🔑 Login | `POST /api/auth/login {"password"}` → `{access_token, expires_in: 3600}`; admin routes need `Authorization: Bearer <token>` |
| 🧂 Password | Stored only as an **Argon2id** hash (19 MiB, 2 iterations), verified one at a time so a login burst can't exhaust a 512 MB host |
| 🎫 Tokens | HS256 JWT signed with `JWT_SECRET` (≥ 32 chars); requires `exp`, `iat`, `sub` |
| 🚦 Rate limit | 5 attempts a minute per IP (429 + `Retry-After`) |
| 🔒 Off by default | 503 on admin routes until both `ADMIN_PASSWORD_HASH` and `JWT_SECRET` are set |

💡 Make the hash with `python scripts/dev.py hash-password`. In a `.env` read by Docker Compose, wrap it in **single quotes** (it contains `$`).

---

## 💓 `GET /health`

Runs `SELECT 1` and reports the consumer's and producer's heartbeats (older than 30 s means offline). It returns **200 whenever the API and database work**, even if a worker is down (e.g. Aiven powered off), so Render doesn't restart-loop. It returns **503 only when the database is unreachable**.

---

## 🔑 Settings

See [`.env.example`](.env.example).

| Who | Needs |
|---|---|
| 🔄 Consumer | `DATABASE_URL`, `KAFKA_BOOTSTRAP_SERVERS` (optional `CONSUMER_ID`, default `consumer-<hostname>`) |
| ⚡ API | the above, plus `CORS_ORIGINS`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `GEMINI_*`, `AI_*` |

---

## ✅ Tests

```bash
python scripts/dev.py test        # in Docker, against a real Postgres and Kafka
pytest -m "not integration"       # unit tests alone
```

No test calls OpenF1, Supabase or Gemini: they use [`fixtures/`](../fixtures/README.md), [`contracts/`](../contracts/README.md) and a scripted model.
