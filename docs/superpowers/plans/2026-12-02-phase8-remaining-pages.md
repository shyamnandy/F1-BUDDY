# Phase 8 remaining pages: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship every remaining page of the dashboard on real APIs: Engineer Overview, Driver, Driver Comparison,
Anomalies (list and detail), Replay/Telemetry and Admin. Each page is in the header nav, and every data card has
"Ask about this".

**Architecture:**
- **Backend** (smallest set): a pace endpoint (`GET /api/sessions/{key}/pace`, which also carries per-stint
  degradation), admin producer commands through the existing `producer_commands` queue, and 18 new assistant card
  ids.
- **Frontend:** a shared API layer and one stacked-chart component, then one task per page. The Driver and
  Comparison pages read their cars from the shareable `drivers` URL parameter (the header's driver dropdown). The
  lap shown is the dashboard's lap (the slider), so the views stay linked.

**Tech stack:** FastAPI, psycopg 3 and pytest (backend). React 19, TypeScript, Vite, Tailwind 4, Recharts, React
Router 8, TanStack Query 5, Vitest and React Testing Library (frontend).

**Spec:**
- `docs/superpowers/specs/2026-11-30-phase8-frontend-design.md` (§5.6 pages, §5.7 insight features, §6 backend, §8
  architecture);
- the cut scope in `docs/superpowers/handoff.md` → "Next: the remaining pages".

## Global constraints

- **Never commit, push, `git add`, stash, reset or check out.** The owner commits everything. Leave changes in the
  working tree.
- **No new dependencies** (npm or pip). The stack is fixed (spec §3): no component library.
- **$0, no Gemini quota:** no test, script or browser check calls Gemini, types a free question or presses an Ask
  button.
- **Admin token:** kept in memory, with sessionStorage as the fallback (`f1.admin`). Never localStorage, never
  logged, never in a URL.
- **Charts:**
  - at most 2,000 points per series;
  - each has an accessible name (`<figure aria-label>`) and a "Show as table" view (`ChartTable`);
  - team colours go through `readableOn(colour, CARD_SURFACE[theme])`;
  - the second driver's line is dashed (`DASH` from `components/overview/emphasis.tsx`);
  - missing values stay gaps (`connectNulls={false}`), never zeros.
- **Numbers:**
  - named directions, not signs ("VER 0.412 s faster", "brakes 12 m later");
  - units: m:ss.sss (`formatLapTime`), s with 3 decimals for deltas, km/h, rpm, %, m;
  - number cells use the `tabular` class.
- **Provenance:** `Badge` tone `official` (timing, results, race control), `derived` (positions, pace stats, anomalies)
  or `approximate` (anything along the lap distance, "~22 m").
- **Every data card has:**
  - a loading `Skeleton`;
  - an `EmptyState` saying why it's empty;
  - an `ErrorState` (an `ApiError` gets no retry button, a lost connection does);
  - an `AskAboutThis`. The Admin controls (sign-in, replay control, detection) are forms, not data, and have none.
- **Design:**
  - theme tokens only (`bg-card`, `text-muted`, `border-line`, `text-accent-ink`, `bg-seg` …), no raw hex except
    team colours;
  - both themes must read well;
  - 44 px minimum targets for main controls (`min-h-10` in the existing style);
  - sentence-case copy in plain English;
  - follow the look of the existing Overview cards. This is the owner's product, with its own identity.
- **Persona:** the persona switch changes only the Overview's content. The other pages show the same material for
  both personas.
- **Backend:**
  - errors only through `invalid()`, `not_found()` or `ApiError` (the envelope);
  - an unknown session gives 404;
  - pure analytics functions take no database connection;
  - write the test first.
- **Codebase questions:** run `graphify query "<question>"` before your first grep or source read (project rule).
  Don't run `graphify update`: the controller runs it once at the end.
- **Commands:**
  - backend tests: `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths>`
    from `C:\dev\F1-BUDDY`;
  - frontend, from the upper-case path `C:\dev\F1-BUDDY\frontend`: `npm test -- <file>`, then `npm run lint`,
    `npm run typecheck` and `npm run build` before reporting.

## Review focus

The five unexercised inputs most likely to bite a user. Each has a pinning test in the task named.

1. **A stale or empty driver choice:**
   - **Input:** `/driver` or `/compare` with no `drivers`, one driver short, or a car number that isn't in this session
     (a link shared from another race, or after a session switch).
   - **Expected:** a driver picker with a reason. No crash, and no 404 loop. Tested in Tasks 6 and 7.
2. **A comparison the API refuses (422):**
   - **Input:** no clean lap for one car, `same_lap` on a lap one car never completed, or a bad range.
   - **Expected:** the API's message inline in the "Laps compared" card, the mode control still usable, and no retry
     button. Tested in Task 7.
3. **The admin token expires or is revoked mid-session:**
   - **Input:** any admin call answers 401.
   - **Expected:** signed out, with "Your sign-in expired. Sign in again." Controls go back to the login form, and
     sessionStorage is cleared. Tested in Task 10.
4. **The producer is offline:**
   - **Input:** no heartbeat for 30 s or more.
   - **Expected:** the API refuses commands with 503 `producer_offline`, and the UI disables every replay button and
     says why. Tested in Tasks 2 and 10.
5. **Anomalies before or after a failed run:**
   - **Input:** no detection run yet, a run still RUNNING, or the latest run FAILED (with older results still
     listed).
   - **Expected:** each case says so explicitly, never just "0 anomalies". Tested in Task 8 (list) and Task 5
     (strongest anomalies).

---

## File structure

```
backend/app/analytics/pace.py                       NEW  pure pace table + stint pace (Task 1)
backend/app/services/race_state_service.py          MOD  pace(conn, session_key) (Task 1)
backend/app/schemas/api.py                          MOD  StintPace, PaceRow, Pace (Task 1)
backend/app/controllers/sessions.py                 MOD  GET /{key}/pace (Task 1)
backend/app/repositories/producer.py                NEW  producer_alive, insert_command, get_command (Task 2)
backend/app/schemas/producer.py                     NEW  request/response models (Task 2)
backend/app/controllers/admin.py                    MOD  POST/GET producer commands (Task 2)
backend/app/schemas/ai.py, backend/app/ai/context.py MOD 18 card ids (Task 3)
frontend/src/components/assistant/cardAsks.ts, AskAboutThis.tsx, state/assistant.tsx  MOD (Task 3)
frontend/src/api/types.ts, api/client.ts, hooks/queries.ts                            MOD (Task 4)
frontend/src/state/admin.tsx                        NEW  admin token provider (Task 4)
frontend/src/components/layout/nav.ts, Header.tsx   NEW/MOD  nav row (Task 4)
frontend/src/components/ui/Cell.tsx, KpiTile.tsx, SeverityBadge.tsx  NEW (Task 4)
frontend/src/components/charts/StackedChart.tsx     NEW  shared multi-panel line chart (Task 4)
frontend/src/utils/labels.ts                        NEW  lap-reason, anomaly-type and unit labels (Task 4)
frontend/src/components/engineer/*                  NEW  KpiCard, PaceTable, StrongestAnomalies, DataTrustCard (Task 5)
frontend/src/pages/DriverPage.tsx + components/driver/*       NEW (Task 6)
frontend/src/pages/ComparePage.tsx + components/compare/*     NEW (Task 7)
frontend/src/pages/AnomaliesPage.tsx, AnomalyPage.tsx + components/anomalies/*  NEW (Task 8)
frontend/src/pages/ReplayPage.tsx + components/replay/*       NEW (Task 9)
frontend/src/pages/AdminPage.tsx + components/admin/*         NEW (Task 10)
frontend/src/components/race/DriverPicker.tsx       NEW  shared "choose a driver" card (Task 6)
scripts/browser_check.py, frontend/README.md        MOD (Task 11)
```

---

### Task 1: Pace endpoint (backend)

**Files:**
- Create: `backend/app/analytics/pace.py`
- Modify: `backend/app/services/race_state_service.py` (add `pace()` next to `sectors()`), `backend/app/schemas/api.py`,
  `backend/app/controllers/sessions.py`
- Test: `backend/tests/unit/test_pace.py`, `backend/tests/integration/test_api_overview.py` (append)

**Interfaces:**
- Produces: `GET /api/sessions/{session_key}/pace` → `Pace`. The JSON shape (pydantic, in `schemas/api.py`):

```python
class StintPace(BaseModel):
    stint_number: int | None
    compound: str | None
    lap_start: int | None
    lap_end: int | None
    clean_laps: int
    median_clean_s: float | None
    degradation_s_per_lap: float | None   # Theil-Sen over the stint's clean laps; None under 3 laps

class PaceRow(BaseModel):
    driver_number: int
    acronym: str | None
    team_colour: str | None
    laps: int                  # laps with a classification
    clean_laps: int
    excluded_laps: int
    excluded: dict[str, int]   # reason string (as in ClassifiedLap.reasons) -> laps; a lap counts once per reason
    best_clean_s: float | None
    best_clean_lap: int | None
    median_clean_s: float | None
    std_s: float | None
    mad_s: float | None
    rank: int | None           # by median_clean_s among drivers with >= 3 clean laps; 1 = quickest
    behind_best_median_s: float | None  # median_clean_s minus the quickest ranked median, 3 dp; None if unranked
    stints: list[StintPace]

class Pace(BaseModel):
    session_key: int
    total_laps: int            # all classified laps in the session
    clean_laps: int
    ranked: int                # drivers with a rank
    drivers: list[PaceRow]     # official order (as sectors()), then any others by number
    provenance: dict[str, str]
```

- [ ] **Step 1: Write the failing unit test** `test_pace_table_hand_known_values` in `tests/unit/test_pace.py`.
  Build `LapClass` rows by hand:
  - **driver 1:**
    - lap 1 (90.5, not clean, `["lap_1"]`);
    - laps 2–5 clean at 90.0, 91.0, 92.0 and 93.0;
    - lap 6 (120.0, not clean, `["race_period:SC", "in_lap"]`);
    - one stint `{"driver_number": 1, "stint_number": 1, "compound": "MEDIUM", "lap_start": 1, "lap_end": 6}`.
  - **driver 2:**
    - clean laps 2–4 at 89.0, 89.5 and 95.0;
    - stint 1 HARD, laps 1–4.
  - **driver 3:** clean laps 2–3 at 88.0 and 88.1. No stints.
  - Call `pace_table(classes, stints, order=[2, 1, 3])`.
  - Assert the order is `[2, 1, 3]`.
  - Assert driver 1:
    - `best_clean_s == 90.0` and `best_clean_lap == 2`;
    - `median_clean_s == 91.5`;
    - `std_s == 1.291` and `mad_s == 1.0`;
    - `clean_laps == 4` and `excluded_laps == 2`;
    - `excluded == {"lap_1": 1, "race_period:SC": 1, "in_lap": 1}`;
    - `rank == 2` and `behind_best_median_s == 2.0`;
    - `stints[0]` has `clean_laps == 4`, `median_clean_s == 91.5` and `degradation_s_per_lap == 1.0`.
  - Assert driver 2: `rank == 1` and `behind_best_median_s == 0.0`.
  - Assert driver 3: `rank is None`, `behind_best_median_s is None` and `stints == []`.
  - Assert the totals: `total_laps == 11`, `clean_laps == 9` and `ranked == 2`.
- [ ] **Step 2: Run it.** It fails with an `ImportError`.
- [ ] **Step 3: Implement `pace_table(classes: list[LapClass], stints: list[dict], order: list[int]) -> dict`.**
  - Put it in `app/analytics/pace.py` with `MIN_RANKED_CLEAN_LAPS = 3`.
  - Use `metrics.consistency` and `metrics.theil_sen_slope`.
  - Round medians to 3 dp and degradation to 3 dp, as `lap_report.stint_summary` does.
  - A lap with `lap_duration is None` never counts as clean.
  - Return the dict without `acronym` and `team_colour`.
- [ ] **Step 4: Run it.** It passes.
- [ ] **Step 5: Write the failing integration tests** in `test_api_overview.py`, on the synthetic race:
  - `test_pace_matches_the_classified_laps`: `GET /api/sessions/{SESSION}/pace` returns 200. For every driver,
    `clean_laps` equals the count of `clean` laps for that driver in `GET /api/sessions/{SESSION}/laps`, and
    the top-level `total_laps` equals the length of the unfiltered `/laps` list.
  - `test_pace_unknown_session_is_404`: session 999999 returns 404 with the envelope.
- [ ] **Step 6: Implement `pace(conn, session_key) -> dict | None`** in `race_state_service.py`.
  - Load the context, then `classify(conn, ctx, all drivers)`.
  - Order the drivers with `_official_order`, built as in `sectors()`.
  - Add the acronym and team colour from `ctx.drivers`.
  - Use `provenance = {"pace": "Derived from official lap times; clean laps only (lap 1, pit in/out laps, SC/VSC/red-flag laps and laps with incomplete telemetry are left out).", "degradation": "Trend of clean-lap times within a stint; fuel burn-off is mixed in (fuel load isn't in the data)."}`.
  - Add the route `@router.get("/{session_key}/pace", response_model=Pace)` after `/sectors`.
- [ ] **Step 7: Run** `tests/unit/test_pace.py tests/integration/test_api_overview.py`. They pass.

### Task 2: Admin producer commands (backend)

**Files:**
- Create: `backend/app/repositories/producer.py`, `backend/app/schemas/producer.py`
- Modify: `backend/app/controllers/admin.py`
- Test: `backend/tests/integration/test_api_producer.py` (new; reuse the login fixtures pattern of
  `test_api_anomalies.py`: `create_app(db, admin_password_hash=..., jwt_secret=...)`)

**Interfaces:**
- Produces:
  - `POST /api/admin/producer/commands`:
    - body `{"command": "start"|"pause"|"resume"|"stop", "args": {...}}`;
    - answers 202 `{"command_id": int, "command": str, "status": "pending"}`.
  - `GET /api/admin/producer/commands/{command_id}`: answers 200 `ProducerCommand`
    `{command_id, command, args, status, result, error, created_at, finished_at}`. Its status is one of `pending`,
    `accepted`, `rejected`, `expired`, `done` or `failed`.
- Both need the admin bearer token (the router dependency already does this).
- `schemas/producer.py`:

```python
class StartArgs(BaseModel):          # mirrors the producer's own StartArgs (producer/app/main.py), minus from/until
    model_config = ConfigDict(extra="forbid")
    session_key: int
    mode: Literal["paced", "backfill"] = "paced"
    speed: float = Field(1.0, gt=0, le=100)
    drivers: list[int] | None = Field(None, min_length=1)   # each 0..99
class ResumeArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    replay_id: uuid.UUID | None = None
class ProducerCommandRequest(BaseModel):
    command: Literal["start", "pause", "resume", "stop"]
    args: dict[str, Any] = {}
class CommandQueued(BaseModel): command_id: int; command: str; status: str
class ProducerCommand(BaseModel): command_id: int; command: str; args: dict[str, Any]; status: str;
    result: dict[str, Any] | None; error: str | None; created_at: datetime; finished_at: datetime | None
```

- `repositories/producer.py`:
  - `producer_alive(conn, offline_after_s: int = 30) -> bool`: the newest `producer_status.last_heartbeat` is
    younger than the limit;
  - `insert_command(conn, command: str, args: dict) -> int`;
  - `get_command(conn, command_id: int) -> dict | None`.

- [ ] **Step 1: Write the failing tests** in `test_api_producer.py`:
  - `test_commands_need_an_admin_token`: a POST without the header gives 401.
  - `test_start_is_refused_while_the_producer_is_offline`: no fresh `producer_status` row gives 503, error code
    `producer_offline`, and the message `The producer is offline, so it can't take commands.`
  - `test_start_is_queued_when_the_producer_is_alive`:
    - upsert a `producer_status` row with `last_heartbeat = now()`;
    - POST `start` with `{"session_key": SESSION, "mode": "backfill", "speed": 2, "drivers": [1]}` gives 202;
    - the `producer_commands` row has `status = 'pending'` and its `args` equal exactly what was sent;
    - `GET .../commands/{id}` returns `status == "pending"` and `result is None`.
  - `test_invalid_start_args_are_422`: `{"session_key": SESSION, "speed": 0}` and `{"session_key": SESSION, "x": 1}`
    each give 422 `validation_error`.
  - `test_pause_and_stop_take_no_args`: `{"command": "pause", "args": {"a": 1}}` gives 422.
  - `test_unknown_command_id_is_404`.
  - `test_command_result_is_reported`:
    - update the row to `status = 'accepted'`, `result = '{"replay_id": "x"}'` and `finished_at = now()`;
    - GET reflects all three.
  - Clean up `producer_status` and `producer_commands` rows in a fixture, so the other modules aren't affected.
- [ ] **Step 2: Run them.** They fail (404 route).
- [ ] **Step 3: Implement the repository, the schemas and both routes** in `controllers/admin.py`.
  - Validate `args` with `StartArgs` or `ResumeArgs`, or require `{}` for pause and stop. Turn a `ValidationError`
    into `invalid("Invalid start arguments: …", details)`, with details as in the existing controllers.
  - Store `model_dump(mode="json", exclude_none=True)` for start and resume.
  - Check `producer_alive` before inserting. Otherwise raise `ApiError(503, "producer_offline", ...)`.
- [ ] **Step 4: Run** `tests/integration/test_api_producer.py tests/integration/test_api_anomalies.py`. They pass.

### Task 3: Assistant card plumbing (both stacks)

**Files:**
- Modify:
  - `backend/app/schemas/ai.py` (`CardId`);
  - `backend/app/ai/context.py` (`CARDS`);
  - `frontend/src/api/types.ts` (`CardId`);
  - `frontend/src/components/assistant/cardAsks.ts`;
  - `frontend/src/components/assistant/AskAboutThis.tsx`;
  - `frontend/src/state/assistant.tsx` (`AskOptions`, `ask`).
- Test:
  - `backend/tests/unit/test_ai_context.py` (append);
  - `frontend/tests/assistantState.test.tsx` (append);
  - `frontend/tests/AskAboutThis.test.tsx` (new, or append to an existing ask test).

**Interfaces:**
- Produces 18 new card ids (both stacks, identical spelling). The CARDS (title, what it shows) text is pinned:

| id | title | what it shows |
|---|---|---|
| kpis | Data at a glance | how much data backs this analysis: clean laps, race periods, anomalies found and telemetry samples |
| pace | Race pace | each driver's best and median clean lap, consistency, rank in the field and laps left out, from lap times |
| strongest_anomalies | Strongest anomalies | the highest-severity anomalies the detector found in this race |
| data_trust | Data trust | pipeline health, replay progress, consumer lag and failed messages, and where each number comes from |
| driver_summary | Driver summary | one driver's result, pace rank, best lap and stints |
| lap_times | Lap times | one driver's lap times over the race, clean laps marked, with Safety Car periods |
| driver_laps | Laps | one driver's laps with sector times and why each excluded lap was left out |
| driver_stints | Stints | one driver's stints: compound, laps, median clean lap and degradation per lap |
| lap_analysis | Lap analysis | one lap in detail: speed, throttle and brake over distance, braking zones, gears and speed traps |
| comparison | Laps compared | which laps of two drivers are compared, their conditions, the lap and sector deltas |
| comparison_delta | Delta over the lap | the time gap between two drivers along the lap distance |
| comparison_traces | Speed, throttle and brake | two drivers' speed, throttle and brake traces overlaid along the lap |
| comparison_segments | Where the time went | the corners and straights where one driver gained or lost time against the other |
| comparison_corners | Corner by corner | braking points, minimum speeds and throttle pick-up of two drivers per braking zone |
| anomaly_list | Anomalies | the anomalies the detector found, filtered by driver, lap, type and severity |
| anomaly_detail | Anomaly | one anomaly: what was observed against the driver's baseline, where and in what situation |
| replay_status | Replay status | the historical replay's progress: producer, run, checkpoint, rows persisted and consumer lag |
| telemetry | Telemetry | one driver's speed, RPM, throttle, brake and gear over a lap |

- `CardAsk.question` takes `{ lap?: number; driver?: string; other?: string; subject?: string }`. Questions, with
  `atLap` and `withDrivers` in brackets:
  - `kpis`: "What data backs this race analysis, and how much of it is clean?" (false, false)
  - `pace`: "Compare the drivers' race pace: best and median clean laps, consistency and the laps left out." (false, true)
  - `strongest_anomalies`: "Explain the strongest anomalies in this race." (false, false)
  - `data_trust`: "How complete and trustworthy is the data behind this race?" (false, false)
  - `driver_summary`: ``Summarise ${driver}'s race.`` (false, true)
  - `lap_times`: ``How did ${driver}'s lap times develop over the race?`` (false, true)
  - `driver_laps`: ``Which of ${driver}'s laps were clean, and why were the others left out?`` (false, true)
  - `driver_stints`: ``How did ${driver}'s stints and tyre degradation go?`` (false, true)
  - `lap_analysis`: ``Analyse ${driver}'s lap ${lap}: braking, corners and throttle.`` (false, true)
  - `comparison`: ``Compare ${driver} and ${other} on the laps compared.`` (false, true)
  - `comparison_delta`: ``Where did ${driver} gain and lose time against ${other} over the lap?`` (false, true)
  - `comparison_traces`: ``How did ${driver}'s and ${other}'s speed, throttle and braking differ?`` (false, true)
  - `comparison_segments`: ``Which corners and straights decided the gap between ${driver} and ${other}?`` (false, true)
  - `comparison_corners`: ``Compare ${driver} and ${other} corner by corner: braking points and minimum speeds.`` (false, true)
  - `anomaly_list`: "Which anomalies stand out in this race, and what might explain them?" (false, false)
  - `anomaly_detail`: ``Explain this anomaly: ${subject}.`` (false, false)
  - `replay_status`: "What is the replay pipeline doing, and is the data complete?" (false, false)
  - `telemetry`: ``Analyse ${driver}'s telemetry on lap ${lap}.`` (true, true)
- `CARD_TITLES` gets each title from the table.
- `AskAboutThis` props become
  `{ card: CardId; lap?: number; driver?: string; other?: string; subject?: string; drivers?: number[]; laps?: number[] }`.
  `drivers` and `laps` are explicit overrides passed into `ask`.
- `AskOptions` gains `drivers?: number[]` and `laps?: number[]`. In `ask`, the query sends:
  - `drivers: options.drivers ?? (withDrivers && drivers.length ? drivers : undefined)`;
  - `laps: options.laps?.length ? options.laps : undefined`.
- **Consumes:** nothing new.

- [ ] **Step 1: Write the failing tests:**
  - **Backend:** `test_every_card_id_has_a_card_line`: `set(typing.get_args(CardId)) == set(CARDS)`.
    `test_new_card_line_names_the_card`: the prompt built for `card="pace"` contains
    `'"Ask about this" on the Race pace card'`. Follow how the existing card test calls the builder.
  - **Frontend:** `ask(question, { card: "lap_analysis", drivers: [44], laps: [12] })` posts `drivers: [44]` and
    `laps: [12]`, even when the URL's drivers are `3,63`. `AskAboutThis card="comparison" driver="VER" other="LEC"`
    has the accessible name `Ask the assistant about Laps compared`, and asks
    `Compare VER and LEC on the laps compared.`
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement** the code above.
- [ ] **Step 4: Run the tests:**
  - `tests/unit/test_ai_context.py tests/unit/test_ai_prompts.py tests/integration/test_api_ai.py` (backend);
  - `npm test -- assistantState AskAboutThis`.
  All pass.

### Task 4: Frontend foundation: API layer, admin token, nav row, shared UI, stacked chart

**Files:**
- Modify: `frontend/src/api/types.ts`, `frontend/src/api/client.ts`, `frontend/src/hooks/queries.ts`,
  `frontend/src/components/layout/Header.tsx`, `frontend/src/App.tsx` (wrap in `AdminProvider`),
  `frontend/src/pages/FanOverview.tsx` (use the moved `Cell`)
- Create: `frontend/src/state/admin.tsx`, `frontend/src/components/layout/nav.ts`, `frontend/src/components/ui/Cell.tsx`,
  `frontend/src/components/ui/KpiTile.tsx`, `frontend/src/components/ui/SeverityBadge.tsx`,
  `frontend/src/components/charts/StackedChart.tsx`, `frontend/src/utils/labels.ts`
- Test: `frontend/tests/adminState.test.tsx`, `frontend/tests/StackedChart.test.tsx`, `frontend/tests/labels.test.ts`,
  `frontend/tests/Shell.test.tsx` (append: nav), `frontend/tests/api-fixtures.ts` (add fixtures)

**Interfaces (produces; later tasks rely on these names):**
- **types.ts:** mirror the backend models field for field:
  - `ClassifiedLap` (everything in backend `schemas/api.py` `Lap`, plus `clean`, `reasons`, `flags`, `valid_samples`
    and `max_gap_s`);
  - `StintPace`, `PaceRow`, `Pace` (Task 1);
  - `Conditions`, `ZoneMetrics`, `LapZone`, `StintSummary`, `LapDetail`, `LapTrace` and `LapAnalysis`;
  - `ComparedLap`, `Segment`, `ZoneDeltas`, `ComparedZone`, `ComparisonTrace` and `Comparison`, with
    `ComparisonMode = "fastest_clean" | "same_lap" | "median_clean"`;
  - `DetectionRun` (`summary: { by_severity?: Record<"low"|"medium"|"high", number>; by_type?: Record<string, number>; laps_analysed?: number; drivers_analysed?: number; anomalies?: number }`);
  - `Anomaly` (`context: AnomalyContext`, which has optional `segment?: { distance_m: (number|null)[]; observed_kmh: (number|null)[]; baseline_kmh: (number|null)[] }`,
    `race_situation?: string`, `where?: string[]`, `threshold?: string`, `conditions?: Conditions` and
    `flags?: string[]`);
  - `AnomalyList`;
  - `AccessToken`;
  - `CommandName = "start"|"pause"|"resume"|"stop"`, `CommandQueued` and `ProducerCommand`.
  - Change the return type of `useLaps` to `ClassifiedLap[]`.
- **client.ts:**
  - `apiGet<T>(path, params = {}, token?: string)` and `apiPost<T>(path, body, token?: string)` add
    `Authorization: Bearer <token>` when a token is given.
  - `Params` values may also be `string[]`, sent as repeated keys (`anomaly_type=a&anomaly_type=b`).
- **queries.ts:**
  - `usePace(sessionKey)`: `historical<Pace>(sessionKey, "pace")`.
  - `useLapAnalysis(sessionKey, driver?, lap?)`: GET `/api/analytics/lap-analysis` with `session_key`,
    `driver_number` and `lap_number`. Enabled when all three are set, and kept as placeholder data.
  - `useComparison(sessionKey, a?, b?, mode: ComparisonMode, laps?: string)`: GET `/api/analytics/driver-comparison`.
    Enabled when `a` and `b` are set and, for `same_lap` or `median_clean`, when `laps` is set.
  - `interface AnomalyFilters { driver?: number; lap?: number; types: string[]; severities: string[]; order: "time" | "severity"; limit: number; offset: number }`.
  - `useAnomalies(sessionKey, filters)`: GET `/api/anomalies`, mapping to `driver_number`, `lap_number`,
    `anomaly_type[]`, `severity[]`, `order`, `limit` and `offset`. `refetchInterval` is 3000 while
    `latest_run?.status === "RUNNING"`, else false. Use `keepPreviousData`.
  - `useAnomaly(id?)`: GET `/api/anomalies/{id}`.
  - `useLapTelemetry(sessionKey, driver, lap, until?: string)`: `until` is added to the params and the query key.
    The existing callers are unchanged.
  - `useAllLaps(sessionKey)`: `/api/sessions/{key}/laps` with no driver (for Task 5's counts). Enabled with a
    session.
- **state/admin.tsx:**
  - `AdminProvider`, plus `useAdmin(): { token: string | null; expiresAt: number | null; notice: string | null; signIn(password: string): Promise<void>; signOut(notice?: string): void; call<T>(fn: (token: string) => Promise<T>): Promise<T> }`.
  - `signIn` POSTs `/api/auth/login` and keeps `{token, expiresAt: Date.now() + expires_in*1000}` in state and in
    `sessionStorage["f1.admin"]` as JSON. It rethrows the `ApiError`.
  - At mount it restores from sessionStorage, unless the stored token has expired.
  - A timer signs out at `expiresAt` with the notice "Your sign-in expired. Sign in again."
  - `call(fn)` runs `fn(token)`. On an `ApiError` with status 401 it calls `signOut("Your sign-in expired. Sign in again.")`
    and rethrows.
- **nav.ts:** `export interface NavItem { to: string; label: string; end?: boolean }` and
  `export const NAV: NavItem[]`. In this task it holds Overview (`/`, end) and Assistant (`/assistant`). Later tasks
  insert theirs so the final order is: Overview · Driver · Compare · Anomalies · Replay · Assistant · Admin.
- **Header:** the nav moves out of the controls row into its own row below it, inside the same `<header>`:
  - `<nav aria-label="Pages">` renders `NAV` with the existing `navClass`, keeping `search`;
  - it scrolls horizontally on narrow screens (`overflow-x-auto`, no wrapping);
  - the brand, assistant toggle and theme buttons stay in the top row.
- **Cell.tsx:** `export function Cell({ wide, children })`, moved verbatim from `FanOverview`.
- **KpiTile.tsx:** `KpiTile({ label: string; value: string; detail?: string; badge?: ReactNode })`. The value is 28 px
  semibold and tabular; the detail is muted 13 px.
- **SeverityBadge.tsx:** `SeverityBadge({ severity: "low"|"medium"|"high" })`. A dot (`bg-red` high, `bg-amber`
  medium, `bg-muted` low) plus the word "High", "Medium" or "Low"; the colour never carries it alone.
- **labels.ts:**
  - `reasonLabel(reason: string): string`: lap_1 → "Lap 1"; pit_out_lap → "Pit out-lap"; in_lap → "Pit in-lap";
    race_period:SC → "Safety Car"; race_period:VSC → "Virtual Safety Car"; race_period:RED → "Red flag";
    no_lap_time → "No lap time"; telemetry_incomplete → "Telemetry incomplete"; anything else is returned as is.
  - `flagLabel`: slower_than_107pct → "Slower than 107%".
  - `ANOMALY_TYPES`: an ordered list of `{ id, label, unit }`. lap_time_outlier "Lap time outlier" "s";
    speed_deficit "Speed deficit" "km/h"; braking_onset_shift "Braking point shift" "m"; rpm_per_gear
    "RPM in gear" "rpm"; throttle_irregularity "Throttle irregularity" "lifts".
  - `anomalyTypeLabel(id)` and `formatAnomalyValue(type, value: number | null): string`: "—" for null; s with
    3 dp; km/h and m with 1 dp; rpm as an integer with thousands separators; lifts as an integer.
- **StackedChart.tsx:**

```ts
export interface ChartSeries { key: string; label: string; colour: string; dashed?: boolean; values: (number | null)[] }
export interface ChartPanel { id: string; label: string; unit: string; height: number; series: ChartSeries[];
  domain?: [number, number]; step?: boolean; zeroLine?: boolean }
export interface ChartMarker { at: number; label: string }
export function StackedChart(props: { label: string; x: (number | null)[]; xUnit: "m" | "s"; panels: ChartPanel[];
  markers?: ChartMarker[]; tableRows?: number /* default 60 */ }): JSX.Element
```

  - The panels stack vertically. They share the x axis through Recharts `syncId`, so hovering one shows every
    panel's values at that x in one tooltip.
  - The x axis appears only under the last panel: km with 1 dp for `m`, s with 0 dp for `s`.
  - `step` uses `type="stepAfter"`. `zeroLine` draws a `ReferenceLine y={0}`.
  - `markers` are `ReferenceLine`s with small labels in the first panel.
  - The table view samples evenly to at most `tableRows` rows.
  - Series colours go through `readableOn`.

- [ ] **Step 1: Write the failing tests:**
  - **labels.test.ts:** each mapping above; `formatAnomalyValue("rpm_per_gear", 11843.4)` returns `"11,843 rpm"`.
  - **adminState.test.tsx:**
    - `signIn` stores to sessionStorage and never to localStorage (spy on `Storage.prototype.setItem` and check the
      key and storage);
    - a 401 from `call` signs out with the notice;
    - an expired stored token isn't restored;
    - `signOut` clears sessionStorage.
  - **StackedChart.test.tsx:**
    - it renders a figure with the given aria-label;
    - "Show as table" lists at most `tableRows` rows;
    - a `null` value renders as "—" in the table.
  - **Shell.test.tsx:** the nav `getByRole("navigation", { name: "Pages" })` has links in `NAV` order, and they
    keep `?session=…&drivers=…`.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement** everything above. Add fixtures to `tests/api-fixtures.ts`: `pace`, `classifiedLaps`
  (driver 3, about 8 laps with a mix of reasons), `lapAnalysis`, `comparison`, `anomalyList`, `anomalyListEmpty`
  (no runs), `anomaly` (with a segment) and `replayStatusRunning`. Keep them small and hand-made, with plausible
  2026 Baku values.
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. Everything is green (all the existing tests too).

### Task 5: Engineer Overview

**Files:**
- Create: `frontend/src/components/engineer/KpiCard.tsx`, `PaceTable.tsx`, `StrongestAnomalies.tsx`,
  `DataTrustCard.tsx`
- Modify: `frontend/src/pages/EngineerOverview.tsx`, `frontend/src/components/PipelineStatus.tsx` (export `Row`)
- Test: `frontend/tests/EngineerOverview.test.tsx` (new; the existing Overview tests stay green)

**Interfaces:** consumes `usePace`, `useAnomalies`, `useSession`, `useReplayStatus`, `useHealth`, `KpiTile`,
`SeverityBadge`, `Cell`, `labels.ts` and `AskAboutThis` (cards `kpis`, `pace`, `strongest_anomalies`, `data_trust`,
`takeaways`).

**Layout** (`Cell`s in the shell's two columns):
- `TakeawaysCard persona="engineer"` | `KpiCard`
- `PaceTable` (wide)
- `RunningOrderCard` | `SpeedTraceCard` (existing, unchanged)
- `StrongestAnomalies` | `DataTrustCard`

The old `PipelineStatus` card leaves this page; its rows live on in `DataTrustCard`.

- **KpiCard ("Data at a glance"):** four `KpiTile`s in a 2×2 grid:
  - **Clean laps:** `${clean} of ${total}`, detail `${pct}% of laps analysed`, from `Pace`.
  - **Race periods:** the count of `session.periods`, with the detail joining "1 Safety Car · 1 VSC · 1 red flag".
    Zero gives "0" and "Green flag all race".
  - **Anomalies:** `last_completed_run.summary.anomalies`, detail "3 high · 12 medium · 40 low". With no completed
    run: value "—", detail "Detection hasn't run".
  - **Telemetry samples:** `formatCount(session.telemetry_samples)`, detail "Car data at about 3.7 Hz".
  - Badges: derived on the clean laps and anomalies tiles.
- **PaceTable ("Race pace"):**
  - **Columns:**
    - "Driver" (team-colour bar and acronym, linking to `/driver` with `drivers=<n>` and the rest of the query kept);
    - "Best clean" (`formatLapTime`, with "lap N" muted);
    - "Median clean";
    - "Rank" ("P2 of 18", or "—" when unranked, with the title "Fewer than 3 clean laps");
    - "To quickest median" ("+0.412 s"; the quickest shows "Quickest");
    - "Consistency" ("±0.183 s MAD");
    - "Clean laps" ("41 of 51");
    - "Left out" (the top two reasons by count with `reasonLabel`, e.g. "Pit in-lap 2 · Safety Car 4", with the
      full breakdown in a `title`).
  - **Sorting:** the header buttons "Official order" (default), "Median" and "Best" set the sort. The table has a
    caption, and `aria-sort` on the sorted column.
  - **Selection:** the header-selected drivers' rows are highlighted (`bg-bubble`). The row's checkbox-like button
    toggles the driver (`toggleDriver`).
  - Provenance badge: derived, with the title from `provenance.pace`.
- **StrongestAnomalies:**
  - Shows `useAnomalies(sessionKey, { types: [], severities: [], order: "severity", limit: 5, offset: 0 })`. Each
    row has a `SeverityBadge`, the acronym, "Lap N", the type label and the first sentence of `explanation`, and
    links to `/anomalies/<id>` (query kept).
  - The footer link "All anomalies" goes to `/anomalies`.
  - **States:**
    - no completed run: "Detection hasn't run for this session yet." The latest run RUNNING adds "A detection run
      is in progress.";
    - latest run FAILED: a muted line "The latest detection run failed; showing the last completed run.";
    - a completed run with no rows: "The detector found no anomalies in this race."
- **DataTrustCard ("Data trust"):**
  - the `PipelineStatus` rows (API, Database, Kafka broker, Consumer, Producer);
  - "Rows persisted": `progress.inserted`, with duplicates and placeholders;
  - "Failed messages": `consumer.failed_total`;
  - "Last detection": the date of `last_completed_run.finished_at` via `formatDate`, or "Not run";
  - a provenance list: "Lap and sector times, results, race control: official (OpenF1)" · "Positions, gaps,
    pace stats, anomalies: derived from lap times and car data" · "Distances along the lap: approximate, about
    22 m at speed".

- [ ] **Step 1: Write the failing tests:**
  - the engineer overview renders the cards "Data at a glance", "Race pace", "Strongest anomalies" and
    "Data trust", and no "Pipeline status";
  - the pace table shows "P1 of" for the rank-1 fixture driver, and sorting by "Median" reorders rows;
  - the driver link goes to `/driver?…drivers=<n>`;
  - StrongestAnomalies covers all three states (`anomalyListEmpty`, a FAILED latest run with older results, and
    zero rows) with the exact texts above;
  - each card has an "Ask about this" button with the right accessible name.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. All green.

### Task 6: Driver page

**Files:**
- Create:
  - `frontend/src/pages/DriverPage.tsx`;
  - `frontend/src/components/race/DriverPicker.tsx`;
  - `frontend/src/components/driver/DriverSummaryCard.tsx`, `LapTimesChart.tsx`, `DriverLapsCard.tsx`,
    `DriverStintsCard.tsx` and `LapAnalysisCard.tsx`.
- Modify: `App.tsx` (route `/driver`), `nav.ts` (insert "Driver" after Overview)
- Test: `frontend/tests/DriverPage.test.tsx`, `frontend/tests/DriverPicker.test.tsx`

**Interfaces:**
- **Produces** `DriverPicker({ title: string; reason?: string; count: 1 | 2; selected: number[] })`, used again by
  Task 7. It's a card listing the session's roster (`useDrivers`) as buttons (team-colour dot and acronym, plus the
  full name on sm+). Pressing one calls `toggleDriver`.
- **Consumes** `useUrlState().drivers`, `useDashboard()` (`state.data.lap` is the analysed lap; `moment.setLap`),
  `usePace`, `useLaps`, `useRaceProgress` (stints for compound shading), `useResults`, `useLapAnalysis`,
  `useSession` (periods), `StackedChart`, `labels.ts` and `AskAboutThis`.

**Behaviour:**
- **The page's car** is `drivers[0]`:
  - no drivers: `DriverPicker title="Choose a driver" reason="Pick a car here or in the header's driver menu."`;
  - the roster has loaded and `drivers[0]` isn't in it: the same picker with
    `reason="Car N isn't in this session. Pick another."`.
  - A second chosen driver is ignored here. A muted line links "Compare with <B>" to `/compare` (query kept).
- **The analysed lap** is the dashboard's lap (`state.data.lap`, the slider). The lap-times chart and the laps
  table move it with `moment.setLap(n)`.

**Cards** (`Cell`s):
- **DriverSummaryCard** (`driver_summary`), wide:
  - full name, team (colour bar), official result (`useResults`: "P3 · Finished", "DNF · 31 laps");
  - pace rank from `Pace` ("P4 of 18 on median clean pace", or "Not ranked (fewer than 3 clean laps)");
  - best clean lap with its lap;
  - clean laps "41 of 51";
  - stints as compact `TyreIcon` chips with lap ranges.
- **LapTimesChart** ("Lap times", `lap_times`), wide:
  - **x:** lap; **y:** lap time as m:ss.s.
  - **Points:** clean laps are filled dots in the team colour, linked by a line. Excluded laps are hollow muted
    dots (no line) and hold their reason in the tooltip.
  - **Shading:** Safety Car, VSC and red-flag laps get the existing `--sc` tint (`ReferenceArea`, from
    `session.periods`). A `ReferenceLine` marks the analysed lap.
  - **y-domain:** `[best clean − 0.5, best clean × 1.15]`. Laps slower than that aren't plotted; a note says
    "N slow laps (pit stops, Safety Car) are off the scale; they're in the laps table."
  - Clicking a point calls `setLap`. There's a table view.
- **DriverLapsCard** ("Laps", `driver_laps`):
  - **Table:** lap, time, S1–S3, status ("Clean", or the reasons via `reasonLabel` joined with " · ", plus flags).
  - The analysed lap's row is highlighted, with `aria-current="true"`. Each row is a button-like `tr` with a
    keyboard-focusable lap button that sets the lap.
  - The body scrolls with `max-h-[28rem]` and a sticky header.
- **DriverStintsCard** ("Stints", `driver_stints`):
  - one row per `PaceRow.stints` entry: `TyreIcon` compound, "Laps 1–14", clean laps, median clean lap, and
    degradation in words ("+0.083 s per lap" / "0.041 s per lap quicker" when negative, "—" under 3 clean laps);
  - a footnote with `provenance.degradation`.
- **LapAnalysisCard** (`lap_analysis`, with `laps={[lap]}`), wide; title "Lap N in detail":
  - **Facts row:** lap time, S1–S3, speed traps (I1, I2, ST km/h), clean status badge or reasons, conditions
    (`TyreIcon` compound and age, track °C).
  - **StackedChart over distance (`xUnit "m"`):** panels Speed (km/h, h 180), Throttle (%, h 70, domain
    [0, 100]), Brake (on/off, h 50, step, domain [0, 100]) and Gear (h 60, step, domain [0, 8]). The markers are the
    zones' `start_m` with labels.
  - **Stats:** full throttle "62%", braking events, max speed, max RPM.
  - **Zones table:** label, brake onset (m), braking distance (m), minimum speed (km/h) at its distance, minimum
    gear, throttle pick-up (m).
  - `<details>` "Limitations" lists `limitations`.
  - Badge: approximate ("Distance from integrated speed, ±~22 m").
  - **States:**
    - no lap yet: "No completed laps yet at this moment.";
    - the car didn't complete this lap (404 from the API): "<ACR> has no lap N in the data." (no retry);
    - 422: the API message.

- [ ] **Step 1: Write the failing tests:**
  - `/driver` with no drivers shows the "Choose a driver" picker, and pressing a car puts `drivers=<n>` in the URL;
  - `/driver?drivers=99` (not in the roster) shows "Car 99 isn't in this session. Pick another.";
  - with `drivers=3&lap=28`, the summary shows the fixture's rank text, the laps table marks lap 28 as
    `aria-current`, and a reason renders as "Pit in-lap";
  - clicking the lap-27 button in the laps table sets `lap=27` (`LocationProbe`);
  - the lap-analysis card renders a figure labelled "Lap 28 in detail: speed, throttle, brake and gear over
    distance", and the zones table row "Turn 1";
  - a stint with negative degradation reads "quicker";
  - the analysis returns 404, and the card says "has no lap" with no retry button;
  - every card has its Ask button. The Lap analysis ask posts `laps: [28]` and `drivers: [3]` (check the posted
    body).
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. All green.

### Task 7: Driver Comparison page

**Files:**
- Create: `frontend/src/pages/ComparePage.tsx`, `frontend/src/components/compare/LapsComparedCard.tsx`,
  `DeltaCard.tsx`, `TracesCard.tsx`, `SegmentsCard.tsx`, `CornersCard.tsx`, `frontend/src/utils/direction.ts`
- Modify: `App.tsx` (route `/compare`), `nav.ts` (insert "Compare" after Driver)
- Test: `frontend/tests/ComparePage.test.tsx`, `frontend/tests/direction.test.ts`

**Interfaces:**
- Consumes `DriverPicker` (count 2), `useComparison`, `useDrivers`, `useDashboard`, `useUpdateSearch`,
  `StackedChart` and `AskAboutThis` (cards `comparison*`, with `driver={A acronym} other={B acronym}` and
  `laps={[lapA, lapB]}` deduplicated).
- Produces `utils/direction.ts`:
  - `timeDelta(deltaS: number | null, a: string, b: string): string`. A positive delta means A lost time:
    `timeDelta(0.412, "VER", "LEC")` returns "LEC 0.412 s faster"; −0.2 returns "VER 0.200 s faster"; 0 returns
    "Level"; null returns "—".
  - `onsetDelta(m, a, b)`: positive means A brakes later. `onsetDelta(12.3, "VER", "LEC")` returns
    "VER brakes 12 m later". Values under 1 m return "Same point".
  - `speedDelta(kmh, a, b)`: positive means A is faster. `speedDelta(4.6, "VER", "LEC")` returns "VER +4.6 km/h".

**Behaviour:**
- **Cars and settings:**
  - A = `drivers[0]` and B = `drivers[1]`. With fewer than two valid cars, show
    `DriverPicker count={2} title="Choose two drivers to compare"`, whose reason names what's missing.
  - The mode comes from the URL param `mode` (default `fastest_clean`) and the laps from `laps`.
  - `same_lap` with no `laps` uses the dashboard's lap; `median_clean` with no `laps` uses `2-<total laps>`.
  - A `SegmentedControl` (Fastest clean · Same lap · Median clean) and a small form (a lap number for same lap, or
    "from" and "to" for median) set the params in one history entry on Apply.
- **States:** a 422 or 404 from the API shows its message inside "Laps compared", with no retry button. The other
  cards then show `EmptyState` "No comparison to show."

**Cards:**
- **LapsComparedCard** ("Laps compared", `comparison`), wide:
  - the mode controls;
  - two lap chips (A and B: acronym, "Lap 31", lap time, clean or reasons, `TyreIcon` compound and age, track °C);
  - `selection` text;
  - "Over the lap: `timeDelta(lap_delta_s)`";
  - sector deltas S1–S3 with `timeDelta`;
  - speed-trap deltas with `speedDelta`;
  - a plain-words line: "`<faster>` was `<x>` s faster over the lap. Biggest gain for `<A>`: `<biggest_gains[0].label>`;
    biggest loss: `<biggest_losses[0].label>`." Leave out parts that don't exist;
  - `<details>` limitations.
- **DeltaCard** ("Delta over the lap", `comparison_delta`), wide: a `StackedChart` with one panel, `delta_s` (s,
  h 200, `zeroLine`). Panel label: "Gap (s): above zero, `<A>` is behind". The markers are the zones.
- **TracesCard** ("Speed, throttle and brake", `comparison_traces`), wide: panels Speed (h 200), Throttle (h 80)
  and Brake (h 60, step). Each has A (team colour) and B (team colour, dashed). Zone markers.
- **SegmentsCard** ("Where the time went", `comparison_segments`):
  - lists "Biggest gains for `<A>`" and "Biggest losses for `<A>`" (label, "1.2–1.6 km", `timeDelta`);
  - a full segments table under `<details>` "All segments".
- **CornersCard** ("Corner by corner", `comparison_corners`): a table with label, onset A and B (m), `onsetDelta`,
  minimum speed A and B (km/h), `speedDelta`, and throttle pick-up delta (m: "VER on throttle 8 m earlier" when the
  A pick-up is smaller). Badge: approximate.

- [ ] **Step 1: Write the failing tests:**
  - **direction.test.ts:** the examples above.
  - **ComparePage:**
    - with one driver, the picker says "Choose two drivers to compare";
    - with `drivers=3,63`, the fixture renders "Over the lap: … faster", the five card titles and five Ask buttons;
    - choosing "Same lap", entering 30 and pressing Apply gives a URL with `mode=same_lap&laps=30`, and the request
      `/api/analytics/driver-comparison?…mode=same_lap&laps=30` is made (`calls`);
    - a 422 answer shows its message in "Laps compared", with no "Try again" button, and the delta card reads
      "No comparison to show.";
    - the traces figure has the aria-label "Speed, throttle and brake: VER against LEC over distance".
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. All green.

### Task 8: Anomalies list and detail

**Files:**
- Create: `frontend/src/pages/AnomaliesPage.tsx`, `frontend/src/pages/AnomalyPage.tsx`,
  `frontend/src/components/anomalies/AnomalyFilters.tsx`, `AnomalyListCard.tsx`, `RunStatusLine.tsx`,
  `AnomalyDetailCard.tsx`, `AnomalySegmentCard.tsx`
- Modify: `App.tsx` (routes `/anomalies` and `/anomalies/:id`), `nav.ts` (insert "Anomalies" after Compare),
  `frontend/src/state/evidence.ts` (anomaly evidence opens the detail)
- Test: `frontend/tests/AnomaliesPage.test.tsx`, `frontend/tests/AnomalyPage.test.tsx`, `frontend/tests/evidence.test.tsx`
  (append)

**Interfaces:**
- Consumes `useAnomalies`, `useAnomaly`, `useDrivers`, `SeverityBadge`, `labels.ts`, `StackedChart`, `Cell` and
  `AskAboutThis` (`anomaly_list`; `anomaly_detail` with
  `subject="<ACR> <type label> on lap N"`, `drivers={[n]}` and `laps={[lap]}`).
- Produces `RunStatusLine({ list: AnomalyList })`, reused by Task 10.

**Behaviour:**
- **Filters** live in the URL (shareable): `adriver` (car number), `alap` (lap), `types` (comma ids), `sev`
  (comma), `order` (`time` default | `severity`) and `page` (1-based). The page size is 25.
  - **AnomalyFilters card** (no Ask: it's a form):
    - a driver select ("All drivers" plus the roster);
    - a lap number input;
    - type toggle buttons (`aria-pressed`) from `ANOMALY_TYPES`;
    - severity toggle buttons (High, Medium, Low);
    - order `SegmentedControl` (Newest first · Strongest first);
    - "Clear filters".
  - Any filter change resets `page`.
- **AnomalyListCard** ("Anomalies", `anomaly_list`), wide:
  - **RunStatusLine first:**
    - a completed run: "Detection run `<formatDate(finished_at)>` · `<laps_analysed>` laps of `<drivers_analysed>` drivers · method `<method_version>`";
    - latest run RUNNING: "A detection run is in progress; results refresh when it finishes." (the hook polls);
    - latest run FAILED: "The latest detection run failed: `<error>`. Showing the last completed run." (or "No
      results yet." without one).
  - **Table:** severity, driver (team-colour dot and acronym), lap, type, observed against baseline
    (`formatAnomalyValue`), robust z (1 dp), and explanation (clamped to 2 lines). Each row's driver/lap cell links to
    `/anomalies/<id>` with the query kept.
  - **Footer:** "Showing 26–50 of 132", plus Previous and Next buttons (disabled at the ends).
  - **States:**
    - no run at all: "Anomaly detection hasn't run for this session yet. An admin can start it on the Admin page."
      ("Admin page" links to `/admin`);
    - zero rows with filters: "No anomalies match these filters.";
    - zero rows without filters: "The detector found no anomalies in this race."
- **AnomalyPage** (`/anomalies/:id`):
  - A back link "All anomalies" to `/anomalies` (query kept).
  - **AnomalyDetailCard** (`anomaly_detail`), wide:
    - title "`<type label>` · `<ACR>` · Lap N", with `SeverityBadge`;
    - the explanation as the lead paragraph;
    - a definition list: observed / baseline (`formatAnomalyValue`), robust z with `context.threshold`, method,
      race situation, where (`context.where` joined), conditions (compound and age, track °C), flags
      (`flagLabel`), distance "1.84–2.02 km" when present, detection run id (short, muted);
    - a link "Open lap N on the Driver page" to `/driver` with `drivers=<n>&lap=<N>` (other params kept);
    - badge: derived, with the title "Robust z against the driver's own clean laps".
  - **AnomalySegmentCard** ("Speed against the baseline", `anomaly_detail` is the same card id, so use the same
    Ask; render the Ask only on the detail card to avoid a duplicate). A `StackedChart` with one Speed panel:
    observed (team colour) against baseline (muted, dashed), over distance. Without `context.segment`:
    "This anomaly type has no speed trace; it's measured over the whole lap."
  - A 404 for an id that's gone: "This anomaly no longer exists. Results are replaced when detection runs again."
    plus the back link (no retry).
- **evidence.ts:** evidence with `kind === "anomaly"` and an `anomaly_id` navigates to
  `/anomalies/<anomaly_id>?<current query, with lap and drivers set as before>` (one history entry).

- [ ] **Step 1: Write the failing tests:**
  - the list renders the fixture rows, and the run line text;
  - toggling "High" sets `sev=high`, drops `page`, and the request has `severity=high`;
  - Next sets `page=2` and the request has `offset=25`;
  - `anomalyListEmpty` gives the "hasn't run" text with an `/admin` link;
  - a FAILED latest run with a completed run shows the failure line and the rows;
  - zero rows with a filter gives "No anomalies match these filters.";
  - detail: the fixture renders the observed and baseline values with units, the segment figure, and the Driver
    page link `href` containing `drivers=` and `lap=`;
  - detail 404 gives the "no longer exists" text with no retry;
  - evidence: an anomaly takeaway click lands on `/anomalies/<id>`.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. All green.

### Task 9: Replay / Telemetry page

**Files:**
- Create: `frontend/src/pages/ReplayPage.tsx`, `frontend/src/components/replay/ReplayStatusCard.tsx`,
  `TelemetryCard.tsx`
- Modify: `App.tsx` (route `/replay`), `nav.ts` (insert "Replay" after Anomalies)
- Test: `frontend/tests/ReplayPage.test.tsx`

**Interfaces:**
- Consumes `useReplayStatus`, `useSessions`, `useDashboard` (`moment.following`, `moment.at`, `state.data.lap`),
  `useLapTelemetry(…, until)`, `useDrivers`, `StackedChart`, `HistoricalReplayBadge` and `AskAboutThis`
  (`replay_status`; `telemetry` with `driver` and `lap`).
- Produces `ReplayStatusCard()` (no props), reused by Task 10.

**Cards:**
- **ReplayStatusCard** ("Replay status", `replay_status`), wide:
  - **A banner row:** `HistoricalReplayBadge` plus "Historical replay, not live data. Races are replayed from
    recorded OpenF1 data."
  - **Producer:** Online/Offline (dot and word) and state.
  - **Run** (or "No replay has run yet."):
    - session label (from `useSessions`), status (word), mode;
    - effective speed "×2.0", events published, and the error in red text when present;
    - replay clock (time of day via `toLocaleTimeString`, "—" without one).
  - **Checkpoint:** phase, windows completed, window end.
  - **Persisted:** processed, inserted and duplicates, with a two-segment bar (inserted vs duplicates, labelled,
    with text values), and placeholders.
  - **Consumer:** online/offline, lag total and per partition (`lag` keys), failed messages.
  - Polls through the hook (2 s during a run).
- **TelemetryCard** ("Telemetry", `telemetry`), wide:
  - The car is `drivers[0]`. Without one: `EmptyState` "Choose a driver in the header to see their telemetry."
  - The lap is the dashboard's lap. While `moment.following`, `until = moment.at`, so the chart grows with the
    replay clock.
  - **StackedChart over time (`xUnit "s"`, seconds into the lap):** panels Speed (km/h, h 160), RPM (h 110),
    Throttle (% h 70, [0, 100]), Brake (h 50, step, [0, 100]) and Gear (h 60, step, [0, 8]).
  - **Footnotes:**
    - "DRS isn't used in 2026, so it isn't shown.";
    - when `placeholder_samples > 0`: "N placeholder readings are shown as gaps.";
    - when `downsampled`: "Downsampled to 2,000 of N samples."
  - The missed-lap logic matches `SpeedTraceCard` (reuse its `missedLap` by exporting it from
    `EngineerOverview.tsx`, or move it to `components/race/missedLap.ts`).

- [ ] **Step 1: Write the failing tests:**
  - the banner text renders;
  - `replayStatusRunning` shows "Running", "×2.0" and the inserted and duplicates numbers;
  - with no run: "No replay has run yet.";
  - with `drivers=3&lap=28`, the telemetry figure has the aria-label "Telemetry for VER, lap 28: speed, RPM,
    throttle, brake and gear" and the DRS footnote;
  - while following a run (mock a running status for this session and no `lap` param), the telemetry request
    includes `until=`;
  - no driver gives the empty text.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. All green.

### Task 10: Admin page

**Files:**
- Create: `frontend/src/pages/AdminPage.tsx`, `frontend/src/components/admin/LoginCard.tsx`,
  `ReplayControlCard.tsx`, `DetectionCard.tsx`
- Modify: `App.tsx` (route `/admin`), `nav.ts` (append "Admin" last)
- Test: `frontend/tests/AdminPage.test.tsx`

**Interfaces:** consumes `useAdmin` (`token`, `notice`, `signIn`, `signOut`, `call`), `apiPost`/`apiGet` with a
token, `useReplayStatus`, `isRunActive`, `useSessions`, `useDrivers`, `useAnomalies`, `RunStatusLine` (Task 8),
`ReplayStatusCard` (Task 9) and the TanStack `useQueryClient`.

**Behaviour:**
- **Signed out:** **LoginCard** ("Admin sign-in"):
  - a password field (label "Admin password", `autocomplete="current-password"`) and a "Sign in" button with
    pending state;
  - the `notice` above it when set;
  - errors: the API message for 401 ("Wrong password."), 429 (its message) and 503 not configured; a connection
    error gives `CONNECTION_HINT`;
  - the password is cleared after each attempt;
  - a line: "Admin controls start and stop replays and run anomaly detection. Everything else is public."
- **Signed in:** a strip "Signed in · expires in N min" with a "Sign out" button, then:
  - **ReplayControlCard ("Replay control")**, wide:
    - **Producer state:** "Producer online" or "Producer offline: replay controls are disabled until it's back."
    - **Start form:**
      - session select (sessions list; default the dashboard session);
      - mode `SegmentedControl` (Paced · Backfill);
      - speed number input (0.1–100, step 0.1, default 1; hidden for backfill);
      - drivers: "All drivers" (default) or "Only:" with toggle buttons from the roster;
      - "Start replay".
    - **Run buttons** "Pause", "Resume" and "Stop", enabled only when the producer is alive and
      `run.status` is, respectively:
      - `RUNNING` for Pause;
      - `PAUSED`, `STOPPED`, `FAILED` or `INTERRUPTED` for Resume;
      - one of `isRunActive` for Stop.
      Start is enabled only when the producer is alive and no run is active.
    - **Command log:** each command POSTs `/api/admin/producer/commands` through `call()` and adds a log row
      ("Start · pending", time). The row polls `GET .../commands/{id}` every 1 s until its status isn't `pending`
      (max 60 s, then "No answer from the producer"). It then shows "accepted" with the effective speed from
      `result.effective_speed` when present, or "rejected: `<error>`" / "expired". After an accepted command, the
      card invalidates `["replay-status"]`.
    - A 503 shows "The producer is offline, so it can't take commands."
  - **DetectionCard ("Anomaly detection"):**
    - `RunStatusLine` for the dashboard session (`useAnomalies(sessionKey, {types: [], severities: [], order: "time", limit: 1, offset: 0})`);
    - "Run detection for `<session label>`" POSTs `/api/admin/anomalies/run` with `{session_key}` through `call()`,
      then invalidates the `useAnomalies` queries so the RUNNING line appears and polling starts;
    - a 409 shows "A detection run is already in progress.";
    - the button is disabled while the latest run is RUNNING.
  - **ReplayStatusCard** (Task 9), unchanged.
- The header nav item "Admin" is always visible. The page is public, but the controls need sign-in.

- [ ] **Step 1: Write the failing tests:**
  - signed out, the login form shows. A wrong password (401 fixture) shows "Wrong password." and the field is
    empty;
  - a successful login shows "Replay control", and `sessionStorage` has `f1.admin`;
  - with an offline producer (`replayStatus` fixture with `producer.alive=false`), every replay button is disabled
    and the offline text shows;
  - with the producer alive and no run, pressing Start posts
    `{command: "start", args: {session_key: 11377, mode: "paced", speed: 1}}` with an `Authorization` header (extend
    the `stubApi` call capture to record headers if needed). The log goes from "pending" to "accepted ×1.0" once
    the GET fixture answers accepted;
  - a rejected command shows "rejected: a replay is already active";
  - any admin call answering 401 brings back the login form with "Your sign-in expired. Sign in again.";
  - Run detection posts `{session_key: 11377}`, and a 409 shows "A detection run is already in progress."
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, then lint, typecheck and build. All green.

### Task 11: Browser check, screenshots and docs

**Files:**
- Modify: `scripts/browser_check.py`, `frontend/README.md` (the pages list and routes), `docs/screenshots/`
  (new `phase8-s3-*.png`)

- [ ] **Step 1: Start the local stack** (`python scripts/dev.py up`) and the frontend dev server. Race 11377 must be
  loaded locally. If no detection run exists locally, run `python scripts/dev.py anomalies --session 11377`.
  It uses no Gemini.
- [ ] **Step 2: Extend `scripts/browser_check.py`** to visit, at 1440×900 in the dark theme:
  - `/?session=11377&persona=engineer`;
  - `/driver?session=11377&drivers=<winner>&lap=30`;
  - `/compare?session=11377&drivers=<P1>,<P2>`;
  - `/anomalies?session=11377`, then the first row's detail;
  - `/replay?session=11377&drivers=<winner>&lap=30`;
  - `/admin` (signed out only: never type the password).
  Also take one light-theme shot (Driver) and one 390×844 phone shot (Compare). Fail on any console error or failed
  request (except an expected 404 the page handles). Never press an Ask button or type a question. Screenshots go
  to `docs/screenshots/phase8-s3-<page>.png`.
- [ ] **Step 3: Run it** (as the handoff describes: `BASE_URL=http://localhost:5173`, with `CHROMIUM_ARGS` mapping
  localhost to host.docker.internal). All pages pass with zero console errors.
- [ ] **Step 4: Update `frontend/README.md`'s page list.** Run the full suites: `python scripts/dev.py test`
  (backend and producer), then frontend `npm test`, lint, typecheck and build. Report the counts.
