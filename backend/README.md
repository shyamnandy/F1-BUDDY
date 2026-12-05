# Backend

FastAPI, the Kafka consumer, the analytics engine, anomaly detection, the AI assistant, admin access, and the database migrations. Plain SQL through psycopg 3 (no ORM), with Pydantic v2 for every boundary.

## Processes

| Command | What it does |
|---|---|
| `python -m app.kafka.consumer_worker` | Consumes `f1.telemetry.raw` and `f1.session.reference` and writes them to Postgres |
| `uvicorn app.main:app --workers 1` | The API: `/health`, sessions, drivers, laps, the official results (`/api/sessions/{key}/results`), telemetry, replay status, analytics, anomalies and the assistant |
| `python -m app.analytics.corners --session <key>` | Loads turn numbers for the session's circuit (fetches circuit data over the internet) |
| `python -m app.anomaly_detection.run --session <key>` | Runs anomaly detection for a session and prints what it found |
| `python -m app.auth.passwords` | Asks for the admin password and prints its Argon2id hash, for `ADMIN_PASSWORD_HASH` |
| `python -m app.ai.eval --model <m> --questions q101:q110` | Golden-question eval against the Gemini free tier (uses quota); questions in [evals/](../evals/README.md) |
| `python -m app.ai.examples --session <key> [--persona fan\|engineer]` | Saves an answer for each example question that has none, on the fallback model (uses quota) |
| `python -m app.database.migrate` | Applies `migrations/NNNN_*.sql` in order, once each |

On Render all three run in one container ([deploy/render/Dockerfile](../deploy/render/Dockerfile), [scripts/start-render.sh](../scripts/start-render.sh)). In Docker Compose they're separate services.

## The consumer (spec §6.4)

1. Polls up to 500 messages or 1 s, then validates each one against the event envelope ([app/schemas/events.py](app/schemas/events.py)). Invalid messages go to `f1.dlq` with headers: `error_type`, `error_message`, `failed_at`, and the source topic, partition and offset.
2. Writes the batch **in one transaction**:
   - parent stubs, so telemetry can arrive before its session;
   - bulk inserts for telemetry and race control (`ON CONFLICT DO NOTHING` on `event_id`);
   - upserts for reference rows on their natural keys (unchanged rows aren't touched);
   - `replay_progress` (processed, inserted, duplicates and placeholder counts per replay and partition).
3. Waits until any dead letters are confirmed by Kafka, then **commits offsets synchronously**. Offsets never move before the database commit.

**Delivery is at-least-once, with idempotent persistence.** Redelivery and repeated replays never create duplicate rows, and tests prove it, including a crash between the database commit and the offset commit. It isn't described as exactly-once.

**Errors:**
- **A row the database rejects** (out-of-range value, constraint): the batch is split in halves until that row is isolated. It goes to the DLQ and the rest are stored.
- **Connection problems:** the whole batch is retried up to 5 times, waiting up to 30 s between attempts. If it still fails, the process exits non-zero, so it's restarted and the batch is redelivered.
- **Any other database error:** treated as a bug. The process exits rather than sending the whole stream to the DLQ.

Every 10 s it writes a heartbeat to `consumer_status`: last poll, last commit, broker connected, totals, and lag per partition.

## Analytics (spec §9)

Deterministic Python with numpy in [app/analytics/](app/analytics/). The numbers come from here, never from an LLM.

| Endpoint | What it returns |
|---|---|
| `GET /api/sessions/{key}/laps?driver_number=&clean_only=` | Every lap with `clean`, `reasons` and `flags`, plus telemetry completeness |
| `GET /api/analytics/lap-analysis?session_key=&driver_number=&lap_number=` | One lap: braking zones (turn numbers where verified), throttle, braking, gears and RPM, conditions, and the stint's consistency and degradation |
| `GET /api/analytics/driver-comparison?session_key=&driver_a=&driver_b=&mode=&laps=` | Two laps aligned by distance: delta curve, time lost or gained per segment, per-zone braking, minimum speed and throttle pick-up, sector deltas, conditions, limitations |
| `GET /api/analytics/race-events?session_key=` | Each SC, VSC or red-flag period: pace before and after per driver, and the pit stops made during it |
| `GET /api/sessions/{key}/state?lap=` or `?at=` | The race at the end of a lap, or at a replay-clock instant (resolved to the leader's lap); the last lap by default. See below |

**Comparison modes:**
- `fastest_clean` (default): each driver's fastest clean lap.
- `same_lap` (`laps=28`): the same lap number for both.
- `median_clean` (`laps=20-40`): each driver's lap closest to their median clean lap in that range.

**Exclusion reasons:** `lap_1`, `pit_out_lap`, `in_lap`, `race_period:SC|VSC|RED`, `no_lap_time`, `telemetry_incomplete`. Clean laps slower than 107 % of the driver's clean median are flagged `slower_than_107pct`, not excluded.

**Caveats:** every lap-level result lists them. Car data is sampled at about 3.7 Hz (20–25 m resolution), brake is on/off only, there's no fuel data, distance comes from integrated speed, and traffic is unknown. Comparisons add case-specific caveats too: different compounds or tyre ages, a recent Safety Car, a lap that isn't clean.

**Race state** (Phase 8; rules in [app/analytics/race_state.py](app/analytics/race_state.py)): `lap`, `total_laps`, `moment`, `race_time_s`, `track_status` (GREEN, SC, VSC, RED or CHEQUERED, with the latest race-control message other than a blue flag), the weather at that moment, the fastest lap so far, and the `order`: per car its position, laps completed, `behind_leader_s`, `laps_behind`, `behind_car_ahead_s`, tyre compound and age, stops and `retired`. `provenance` says where the order, the track status and the weather come from.
- **The order comes from summed lap times,** so it leaves out penalties; the official classification is `GET /api/sessions/{key}/results`. A lap without `lap_duration` is timed from the next lap's start.
- **Not every new stint is a stop:** the same compound with the tyre age running on is the same set. OpenF1 starts a stint when the field drives through the pit lane under a Safety Car.
- **Retired** only when a car is behind on laps and its result says DNF, DNS or DSQ (or, with no result, its last lap was never finished). A car whose latest lap isn't stored yet just ranks lower.
- **Errors:** before the first lap is complete, 200 with lap 0 and an empty order. `lap` and `at` together, a lap past the end, or an `at` without a timezone: 422.

**Fan Overview endpoints** (Phase 8 slice 2A), all read from stored laps, stints, race control and results, with no telemetry reads:
- `GET /api/sessions/{key}/race-progress`: per car and lap, the position and `behind_leader_s` (or `laps_behind`), the tyre stints and the official final position and status. Points stop at the laps stored.
- `GET /api/sessions/{key}/sectors`: per car the best and median of sectors 1-3 over its representative laps, plus its top speed, and the field's best per sector.
- `GET /api/sessions/{key}/story`: the key moments by lap, each with its cars and provenance; the finish reads "Chequered flag" until the official result exists.
- `GET /api/sessions/{key}/takeaways?persona=fan|engineer`: a few sentences, each with evidence (a lap and cars) and provenance. Without a result the winner, gain and teammate lines are left out.

`GET /api/sessions/{key}` also lists the race `periods` (SC, VSC, red flag, by lap) that the lap slider shades.

## Anomaly detection (spec §10)

[app/anomaly_detection/](app/anomaly_detection/): deterministic statistics, no LLM. Each lap is compared with **the same driver's clean laps** (lap 1, pit in- and out-laps, SC/VSC/red-flag laps and laps with incomplete telemetry are excluded). A driver needs at least 5 clean laps for a baseline; drivers with fewer are listed in the run's summary as skipped, so "no anomalies" and "not analysed" are never confused.

Robust z = 0.6745 × (x − median) / MAD. When the MAD is 0 (most laps identical), the mean absolute deviation is used instead (scale 1.253314 × mean |x − median|); if that is 0 too, nothing is flagged.

| Type | Baseline | Flagged when |
|---|---|---|
| `lap_time_outlier` | The driver's clean lap times | \|z\| > 3.5 |
| `speed_deficit` | The driver's median speed at each 10 m of the lap (laps aligned by distance to their fastest clean lap) | z > 3.5 for at least 100 m; the MAD is floored at 1 km/h because speeds are whole km/h |
| `braking_onset_shift` | The driver's median brake onset for that zone (zones from the fastest clean lap, with turn numbers where verified) | \|z\| > 3.5 and the shift is larger than the sampling resolution (about 22 m) |
| `rpm_per_gear` | The driver's RPM in that gear, over clean-lap samples off the brake | \|z\| > 5 for at least 3 consecutive samples in the same gear. Braking samples (brake on, or slowing faster than 60 km/h per second) are ignored: OpenF1's gear reading lags the downshifts |
| `throttle_irregularity` | The driver's lift-and-reapply events per lap: full throttle (≥ 99 %), below 80 %, back to full, no braking in between, more than 50 m from a braking zone | z > 3.5, with the scale floored at one event, so at least 4 more than the driver's median |

Severity, a heuristic on \|z\|: below 5 low, 5–8 medium, above 8 high. Placeholder samples (brake/throttle 104, n_gear > 8) are missing data, never anomalies. Each anomaly stores its lap, time and distance range, observed value and baseline, z, severity, method and version, context (tyre compound and age, track temperature, lap flags, zone, where on the lap, the threshold, the lap's race situation (lap 2, the first lap after an SC/VSC/red flag, the driver's final lap), and for distance-based types the lap's speed against the median around it), and an explanation built from a template ("Unusual …", never "fault" or "failure").

**Runs** are recorded in `anomaly_runs` (RUNNING → COMPLETED or FAILED, with a summary or the error). A completed run replaces the session's results for the same method version in one transaction; a failed run leaves the previous results in place. Only one run per session can be RUNNING (a unique index), and a run still RUNNING after 30 minutes counts as interrupted. Anomaly IDs are stable across runs of the same method version.

| Endpoint | What it does |
|---|---|
| `GET /api/anomalies?session_key=&driver_number=&lap_number=&anomaly_type=&severity=&order=time\|severity&limit=&offset=` | The latest results, plus `latest_run` (any state) and `last_completed_run`. `anomaly_type` and `severity` can be repeated. Items leave out the speed segment |
| `GET /api/anomalies/{anomaly_id}` | One anomaly, with the speed segment for the detail view |
| `POST /api/admin/anomalies/run` `{session_key}` | Admin. Starts a run in the background: 202 `{detection_run_id}`, 404 unknown session, 409 if one is running |

On the full 2026 Azerbaijan GP race: 189 findings in 785 clean laps, in 10.6 s on a laptop, with nine checked by hand against raw telemetry ([docs/verification-notes.md](../docs/verification-notes.md) §10).

The synthetic race in [tests/integration/synthetic_race.py](tests/integration/synthetic_race.py) has one known change per method on known laps; the tests check that each is found on its lap, and that unchanged laps, placeholders and excluded pit laps give nothing.

## AI assistant (spec §11)

`POST /api/ai/query {session_key, question, drivers?, laps?, persona?, page?, at_lap?}` answers one question about one session from tool results. The numbers come from the analytics, never from the model. Code: [app/ai/](app/ai/).

- **What the dashboard sends** (Phase 8):
  - `persona`: `fan` (the default) or `engineer`. Shared rules and scope, then that persona's answer style ([app/ai/prompts.py](app/ai/prompts.py)). The answer reports the `persona`, and the log and the cache keep it.
  - `page` (`overview`, `driver`, `compare`, `anomalies`, `replay`, `assistant`) and `at_lap` (1–200): one context line, e.g. "The user is on the Overview page, looking at the race at lap 30 of 51." Both are part of the cache key.
- **Example questions:** `GET /api/ai/examples?session_key=&persona=` lists each persona's example questions ([app/ai/examples.py](app/ai/examples.py)), each with its latest verified answer of the current `ANSWER_VERSION`, or `saved: null`. A saved answer has no age limit and uses no quota. `python scripts/dev.py ai-examples --session 11377 [--persona fan|engineer]` saves the missing ones on the fallback model (`--model` to change it), pausing 13 s between questions, and prints `saved` or `not verified` per question; it stops when the day's quota is used up.

- **Gemini, through google-genai's Interactions API**, the interface Google's docs recommend since June 2026:
  - **Stateless** (`store=false`): the history stays on our side, and the model's steps (including the thought signatures function calling needs) are sent back unchanged.
  - **No hidden retries:** the SDK's own retries are switched off.
- **Manual loop:**
  - At most 4 model calls per question (usually 2: tools, then the answer). Parallel tool calls run concurrently.
  - Invalid arguments, unknown drivers and missing data go back to the model as error results.
- **Tools:**
  - `get_lap_times`, `compare_drivers`, `analyze_lap`, `analyze_speed`, `analyze_braking`, `analyze_throttle`, `analyze_rpm`, `get_anomalies`, `analyze_race_event`, `get_race_result`, `get_running_order`, `get_race_control` and `lookup_knowledge`.
  - The session comes from the request, never from the model. Drivers can be numbers, acronyms or names, resolved through the roster; an ambiguous one makes the model ask.
  - Each result is compact (under ~2k tokens) and carries `evidence`, `limitations` and `data_used`.
  - **No signs to interpret:** comparisons name the driver who comes out ahead (`lap_gap: {faster, by_s}`, `time_gained` per driver, `brakes_later` per zone). A model once reversed a signed delta.
- **Knowledge:** seven curated topics in [app/ai/knowledge/](app/ai/knowledge/) (tyres, race control, vehicle dynamics, weather and track, pit strategy, 2026 regulations, data limitations). Each lists its sources, season and review date, and holds no numbers other than years. They are context for a possible explanation, never evidence.
- **Grounding:** every number in an answer must match a tool or context value within rounding (`1:47.370` counts as 107.370 s; 65 % matches 0.652). Lap, car, turn, zone and gear numbers and context years are identifiers, not claims. An unverified answer is regenerated once (it counts toward the 4 calls), then returned with `verified: false`.
- **Quota:** per Pacific day in `ai_usage`, since Google's daily limits reset at midnight Pacific.
  - **Switching models:** the primary (`GEMINI_MODEL`) is used while a question fits under `AI_PRIMARY_DAILY_REQUEST_CAP`; then the fallback.
  - **Per-minute 429:** waits once (at most 20 s).
  - **Overload:** a 503 or a 30 s timeout hands the question to the other model once, and that model is skipped for 5 minutes, so later questions don't wait on it.
  - **Daily 429:** marks the model used up for the day and restarts the question on the fallback (signatures belong to one model).
  - **Both used up:** 429 with "AI quota reached for today…".
- **Abuse controls:**
  - 5 questions an hour per client IP (429), questions of at most 500 characters;
  - every question is logged in `ai_query_log` with an HMAC of the IP, never the IP itself.
- **Answer cache:** the same normalised question, session, drivers and laps returns the stored answer for 7 days, marked `cached` with its date. It uses no quota and no hourly question. Only verified answers, of the current `ANSWER_VERSION` ([app/ai/prompts.py](app/ai/prompts.py)), are cached; bump it when the prompt or a tool's result format changes.
- **Without `GEMINI_API_KEY`** only cached answers are served; new questions get 503. The tests use a scripted model and never read the key.
- **Eval:** `python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --questions q101:q110` runs golden questions from [evals/golden/baku-2026.json](../evals/golden/baku-2026.json) (225: 25 core, 200 from the benchmark) against the free tier, on the local full race; event questions are asked as of their lap, as in Live mode. Scoring is in [app/ai/golden.py](app/ai/golden.py); results are appended to [evals/results/results.jsonl](../evals/results/results.jsonl). See [evals/README.md](../evals/README.md). Run it in small batches: the Flash models allow about 20 requests a day.

## Admin access (spec §14)

- One admin account: `POST /api/auth/login {"password"}` → `{access_token, token_type, expires_in: 3600}`. Admin routes need `Authorization: Bearer <token>` (401 otherwise).
- The password is stored only as an Argon2id hash (OWASP's minimum parameters: 19 MiB, 2 iterations), verified one at a time so a burst of logins can't exhaust a 512 MB host.
- Tokens are HS256 JWTs signed with `JWT_SECRET` (at least 32 characters); decoding accepts HS256 only and requires `exp`, `iat` and `sub`.
- Login is limited to 5 attempts a minute per client IP (429 with `Retry-After`), kept in memory (one API worker).
- Admin access is off, with 503 on admin routes, until both `ADMIN_PASSWORD_HASH` and `JWT_SECRET` are set. Make the hash with `python scripts/dev.py hash-password`. In a `.env` read by Docker Compose, wrap it in single quotes, because it contains `$` signs.

## `GET /health`

Runs `SELECT 1` and reports the consumer's and producer's heartbeats. A heartbeat older than 30 s means that worker is offline. The endpoint returns 200 whenever the API and database work, even if a worker is down (for example, Aiven is powered off), so Render doesn't restart-loop the service. It returns 503 only when the database is unreachable.

## Settings

See `.env.example`. The consumer needs `DATABASE_URL` and `KAFKA_BOOTSTRAP_SERVERS`. The API also reads `ADMIN_PASSWORD_HASH` and `JWT_SECRET` (admin access), `CORS_ORIGINS`, and the `GEMINI_*` and `AI_*` settings (assistant). `CONSUMER_ID` names it in `consumer_status` (default: `consumer-<hostname>`).

## Tests

`python scripts/dev.py test` runs them in Docker against a real Postgres and Kafka. `-m "not integration"` runs the unit tests alone.
