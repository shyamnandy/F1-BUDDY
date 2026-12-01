# Phase 8 · Slice 1 (the frame) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The dashboard frame, running on real data:
- a header with the persona and theme switches and the session and driver pickers;
- a race strip and lap slider that show the race at a moment;
- a running-order card;
- a docked assistant that answers as a Fan or as a Race Engineer;
- the backend these need: race state, a persona-aware assistant, three new tools, and saved example answers.

**Architecture:**
- **Backend first (Tasks 1–6), each test-first on the recorded Azerbaijan race.** A pure race-state module feeds both the `/state` endpoint and the `get_running_order` tool. The assistant gains persona prompts, persona in its cache and log, two more tools (`get_race_result`, `get_race_control`) and saved example answers.
- **Frontend next (Tasks 7–11):** design tokens and preferences, base components, the shell (header, race strip, lap slider), the Overview's slice-1 cards, and the assistant panel.
- **Task 12:** the browser check and the docs.
- **Later slices:** slices 2–6 get their own plans after this slice's browser check.

**Tech Stack:**
- **Backend:** Python 3.12, FastAPI, psycopg 3 (raw SQL), Pydantic v2, pytest.
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query 5, React Router 8, Recharts 3, Vitest with React Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-phase8-frontend-design.md` (and `F1_Telemetry_Intelligence_Master_Prompt_v2.md` §11–§13).

## Global Constraints

**Process**
- **No commits or pushes.** The owner commits everything; each task ends by listing the files it changed.
- **Backend tests run in Docker.** Start the stack once with `python scripts/dev.py up`, then run from the repo root (written `BT <path>` below):
  `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <path> -v`
  Both full suites: `python scripts/dev.py test`.
- **Frontend tests run from an upper-case drive path** (a lower-case `c:\` path breaks Vitest; see CHALLENGES.md). Written `FT <file>` below:
  `cd C:\dev\F1-BUDDY\frontend; npx vitest run <file>`
  Before finishing a task: `npm run lint; npm run typecheck; npm test; npm run build`.
- **After code changes,** run `graphify update .`.

**Dependencies and cost**
- **No new dependencies,** Python or npm. No component libraries; Markdown is rendered by our own component.
- **`VITE_API_BASE_URL`** is the only build-time variable.
- **$0 only:**
  - never enable billing on the Gemini project;
  - the key stays in `.env` (never exported, never in code);
  - only Task 5's example generation and Task 6's optional eval run spend live quota.

**Honesty**
- A **HISTORICAL REPLAY** badge is always visible, and nothing is presented as live.
- Derived values carry their provenance ("Derived from lap times").
- No "fault", "failure" or "damage" wording.

**API and formats**
- **API conventions:** the error envelope (`app/utils/errors.py`), 404 for an unknown session, bounded queries, and named directions instead of signs (`behind_leader_s`, never a signed gap).
- **Formats:** lap times as m:ss.sss; units s, km/h, rpm, %, °C, m/s; tabular numbers (`font-variant-numeric: tabular-nums`).

**Styling**
- **Skills:** load `apple-hig-designer` (web parts: type scale, spacing, depth, motion, accessibility) and `dataviz` before Task 7, and work within Task 7's tokens.
- **Contrast:** text meets 4.5:1 and non-text marks 3:1 in both themes.

## Review Focus

1. **A replay still in progress.** Cars whose latest lap isn't stored yet, with no official result, must rank lower without being marked retired (OUT). Test: Task 1 `test_a_car_missing_its_latest_lap_is_not_called_retired`.
2. **A session with no laps, results or weather yet** (a replay that has just started). `/state` answers 200 with lap 0 and an empty order; the strip and order card show empty states instead of crashing. Tests:
   - Task 2 `test_a_session_without_laps_answers_lap_zero`;
   - Task 9 `shows dashes when the weather and the moment are missing`;
   - Task 10 `explains an empty order`.
3. **A slow assistant answer** (5–30 s, or a backend that's waking up). Pressing Enter again must not send a second question. Test: Task 11 `does not send twice while an answer is pending`.
4. **Browser storage that throws** (Safari private mode, blocked site data). The theme and persona switches must still work for the visit. Test: Task 7 `keeps working when storage throws`.
5. **A persona switch while an answer is pending.** The answer keeps the persona it was asked as. Test: Task 11 `labels an answer with the persona it was asked as`.

---

### Task 1: Race state at a lap (pure analytics)

**Files:**
- Create: `backend/app/analytics/race_state.py`
- Test: `backend/tests/unit/test_race_state.py`

**Interfaces:**
- Consumes: `RacePeriod` (`app/analytics/race_periods.py`).
- Produces (all pure; dates may be `datetime` or ISO strings, parsed as in `race_periods.py`):
  - **Lap data:**
    - `lap_times(laps: list[dict]) -> dict[int, list[float]]`: per driver, the times of its consecutive completed laps from lap 1.
    - `unfinished_laps(laps: list[dict]) -> set[int]`: drivers whose last lap row has no time and no following lap.
    - `race_start(laps: list[dict]) -> datetime | None`: the earliest lap-1 `date_start`.
    - `laps_completed_at(times: dict[int, list[float]], start: datetime, moment: datetime) -> int`: the most laps any car had completed by `moment`. A lap ends at `start + cumulative`, and a lap ending exactly at `moment` counts.
  - **Tyres:**
    - `real_stops(stints: list[dict]) -> dict[int, list[int]]`: per driver, the first lap of each new set of tyres after the start.
    - `tyre_on_lap(stints: list[dict], driver: int, lap: int) -> tuple[str | None, int | None]`: compound and tyre age (laps) at the end of `lap`.
  - **Order:**
    - `@dataclass(frozen=True) class OrderRow` with fields: `position: int`, `driver_number: int`, `laps_completed: int`, `cumulative_s: float | None`, `behind_leader_s: float | None`, `laps_behind: int | None`, `behind_car_ahead_s: float | None`, `compound: str | None`, `tyre_age_laps: int | None`, `stops: int`, `retired: bool`.
    - `running_order(times, stints, lap: int, statuses: dict[int, str], unfinished: set[int]) -> list[OrderRow]`.
    - `fastest_lap(laps: list[dict], up_to_lap: int) -> dict | None` returning `{"driver_number", "lap", "time_s"}`.
  - **Race control:**
    - `track_status(periods: list[RacePeriod], messages: list[dict], moment: datetime) -> str`, one of `"GREEN"`, `"SC"`, `"VSC"`, `"RED"` or `"CHEQUERED"`.
    - `latest_message(messages: list[dict], moment: datetime) -> dict | None`.

**Rules** (state them in the module docstring; the tests pin each one):
- **Lap time:** `lap_duration`. If that is null and the driver's next lap has a `date_start`, the time is `next.date_start − date_start`; otherwise the lap wasn't completed. Completed laps run consecutively from lap 1.
- **Order at lap N:** each car stands at `laps_completed = min(N, its completed laps)`, with `cumulative_s` the sum of those laps rounded to 0.001. Rank by laps completed (more first), then cumulative time, then driver number. This is a classic lap chart: each car at the end of its own lap N.
- **Gaps** (rounded to 0.001):
  - `behind_leader_s` = this car's cumulative time minus the leader's cumulative time after the same number of laps.
  - `laps_behind` = the number of laps k > `laps_completed` (any later lap the leader completed) with leader cumulative(k) ≤ this car's cumulative.
  - `behind_car_ahead_s` = the difference from the previous row, when both rows have the same laps completed and neither is retired; otherwise None.
  - The leader has `0.0`, `0` and `None`.
- **Retired** means `laps_completed < N` and either the car's status is DNF, DNS or DSQ, or the car has no status and is in `unfinished`. A retired row has `behind_leader_s`, `laps_behind` and `behind_car_ahead_s` set to None.
- **Stops:**
  - A stint after the first is a **continuation** (no stop) when the compound is unchanged and `tyre_age_at_start == prev.tyre_age_at_start + (prev.lap_end − prev.lap_start + 1)`. OpenF1 starts a new stint when cars drive through the pit lane under a Safety Car (lap 36 of the recorded race). Any other new stint is a real stop.
  - `stops` at lap N counts the real stops whose stint starts on or before `laps_completed`.
  - The compound and tyre age come from the stint covering `laps_completed`. Tyre age at the end of lap k is `tyre_age_at_start + (k − lap_start + 1)`.
- **Track status at a moment:**
  - RED, SC or VSC if a period covers it (`start ≤ moment`, and `end` is None or `moment < end`);
  - otherwise CHEQUERED if a message with `flag == "CHEQUERED"` is at or before the moment;
  - otherwise GREEN.
- **Latest message:** `latest_message` skips blue flags (`flag == "BLUE"`).
- **Fastest lap:** `fastest_lap` uses `lap_duration` only, with no timestamp fallback. Ties go to the earlier lap, then the lower car number.

- [ ] **Step 1: Write the failing tests.** Helpers:
  - `T0 = datetime(2026, 9, 26, 11, 3, 50, 711000, tzinfo=UTC)`;
  - `s = lambda x: timedelta(seconds=x)`;
  - `lap(driver, n, start, duration)` builds a laps-table dict;
  - `st(driver, n, compound, lap_start, lap_end, age)` builds a stints-table dict.

```python
def test_cars_rank_by_laps_completed_then_time():
    order = running_order({1: [100.0, 100.0], 2: [99.0, 100.5], 3: [101.0]}, [], 2, {}, set())
    assert [(r.position, r.driver_number, r.laps_completed) for r in order] == [(1, 2, 2), (2, 1, 2), (3, 3, 1)]
    assert (order[0].behind_leader_s, order[1].behind_leader_s, order[1].behind_car_ahead_s) == (0.0, 0.5, 0.5)

def test_a_lap_without_a_time_uses_the_line_crossing_timestamps():
    laps = [lap(1, 1, T0, 100.0), lap(1, 2, T0 + s(100), None), lap(1, 3, T0 + s(201.5), 99.0)]
    assert lap_times(laps) == {1: [100.0, 101.5, 99.0]}

def test_a_lap_never_finished_ends_the_count():
    laps = [lap(5, 1, T0, 100.0), lap(5, 2, T0 + s(100), None)]
    assert lap_times(laps) == {5: [100.0]} and unfinished_laps(laps) == {5}

def test_retired_cars_come_last_without_gaps():
    order = running_order({1: [100.0] * 3, 2: [101.0]}, [], 3, {2: "DNF"}, set())
    assert (order[1].driver_number, order[1].retired, order[1].behind_leader_s) == (2, True, None)

def test_a_car_missing_its_latest_lap_is_not_called_retired():  # Review Focus 1
    order = running_order({1: [100.0] * 3, 2: [101.0] * 2}, [], 3, {}, set())
    assert (order[1].retired, order[1].laps_completed) == (False, 2)

def test_a_lapped_car_counts_the_laps_it_is_down():
    order = running_order({1: [100.0] * 3, 2: [160.0, 160.0]}, [], 3, {2: "Finished"}, set())
    assert (order[1].laps_behind, order[1].retired, order[1].behind_car_ahead_s) == (1, False, None)

def test_a_stint_split_without_new_tyres_is_not_a_stop():
    stints = [st(63, 1, "MEDIUM", 1, 31, 2), st(63, 2, "SOFT", 32, 36, 0), st(63, 3, "SOFT", 37, 51, 5),
              st(30, 1, "SOFT", 1, 31, 0), st(30, 2, "MEDIUM", 32, 36, 0), st(30, 3, "SOFT", 37, 51, 0)]
    assert real_stops(stints) == {63: [32], 30: [32, 37]}
    assert tyre_on_lap(stints, 63, 30) == ("MEDIUM", 32) and tyre_on_lap(stints, 63, 51) == ("SOFT", 20)

def test_stops_count_once_the_out_lap_is_done():
    stints = [st(1, 1, "MEDIUM", 1, 2, 0), st(1, 2, "HARD", 3, 4, 0)]
    at = lambda n: running_order({1: [100.0] * 4}, stints, n, {}, set())[0]
    assert (at(2).stops, at(2).compound, at(3).stops, at(3).compound) == (0, "MEDIUM", 1, "HARD")

def test_the_moment_resolves_to_the_leaders_lap():
    times = {1: [100.0, 100.0], 2: [101.0, 101.0]}
    assert [laps_completed_at(times, T0, T0 + s(x)) for x in (99, 100, 199.9, 200, 900)] == [0, 1, 1, 2, 2]

def test_fastest_lap_so_far_ignores_later_laps():
    laps = [lap(1, 1, T0, 102.0), lap(2, 1, T0, 101.0), lap(1, 2, T0 + s(102), 99.0)]
    assert fastest_lap(laps, 1) == {"driver_number": 2, "lap": 1, "time_s": 101.0}
    assert fastest_lap(laps, 2)["time_s"] == 99.0

def test_track_status_follows_periods_then_the_chequered_flag():
    sc = RacePeriod("SC", T0 + s(10), T0 + s(20), 3, 4)
    flag = {"date": T0 + s(30), "category": "Flag", "flag": "CHEQUERED", "message": "CHEQUERED FLAG"}
    assert [track_status([sc], [flag], T0 + s(x)) for x in (5, 10, 19, 20, 30)] == [
        "GREEN", "SC", "SC", "GREEN", "CHEQUERED"]

def test_latest_message_skips_blue_flags():
    msgs = [{"date": T0, "flag": "YELLOW", "message": "YELLOW IN TRACK SECTOR 6"},
            {"date": T0 + s(1), "flag": "BLUE", "message": "WAVED BLUE FLAG FOR CAR 77 (BOT)"}]
    assert latest_message(msgs, T0 + s(2))["message"] == "YELLOW IN TRACK SECTOR 6"
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_race_state.py` fails with `ModuleNotFoundError: app.analytics.race_state`.
- [ ] **Step 3: Implement `app/analytics/race_state.py`** to the rules above. Pure Python; no database access.
- [ ] **Step 4: Run the tests to see them pass.** `BT tests/unit/test_race_state.py`: all pass.

---

### Task 2: `GET /api/sessions/{key}/state`, and race periods on the session

**Files:**
- Create: `backend/app/services/race_state_service.py`
- Modify:
  - `backend/app/repositories/reads.py` (add `weather_at`, `race_control_messages`);
  - `backend/app/schemas/api.py` (new models; `SessionDetail.periods`);
  - `backend/app/controllers/sessions.py` (the new route, and periods in the session detail).
- Test: `backend/tests/integration/test_api_state.py`

**Interfaces:**
- **Consumes:**
  - Task 1's functions;
  - `load_context` / `SessionContext` (`app/services/analytics_service.py`);
  - `reads.session_results`;
  - `derive_race_periods`.
- **Produces:**
  - `compute_state(ctx: SessionContext, statuses: dict[int, str], *, lap: int | None = None, at: datetime | None = None) -> dict`
    - Returns the keys `lap`, `total_laps`, `moment`, `race_time_s`, `track_status`, `message`, `order` (a `list[OrderRow]`), `fastest_lap` and `periods`.
    - Raises `ValueError` for a lap beyond the last one.
    - Has no database access, so the Task 3 tool reuses it.
  - `race_state(conn, session_key: int, *, lap=None, at=None) -> dict | None` (None means an unknown session). It runs `compute_state`, then adds the weather, acronyms and team colours, giving the `RaceState` shape.
  - `reads.weather_at(conn, session_key, moment) -> dict | None`: the latest row at or before `moment`.
  - `reads.race_control_messages(conn, session_key) -> list[dict]`: rows ordered by date.
  - New models in `schemas/api.py`:

```python
class PeriodSpan(BaseModel): period_type: str; start_lap: int | None; end_lap: int | None
class RaceControlNote(BaseModel): date: datetime; lap: int | None; category: str | None; flag: str | None; message: str
class TrackStatus(BaseModel): status: Literal["GREEN", "SC", "VSC", "RED", "CHEQUERED"]; message: RaceControlNote | None
class WeatherNow(BaseModel): date: datetime; air_temperature_c: float | None; track_temperature_c: float | None
    humidity_pct: float | None; rainfall: bool | None; wind_speed_ms: float | None; wind_direction_deg: int | None
class OrderEntry(BaseModel): position: int; driver_number: int; acronym: str | None; team_name: str | None
    team_colour: str | None; laps_completed: int; behind_leader_s: float | None; laps_behind: int | None
    behind_car_ahead_s: float | None; compound: str | None; tyre_age_laps: int | None; stops: int; retired: bool
class FastestLap(BaseModel): driver_number: int; acronym: str | None; lap: int; time_s: float
class RaceState(BaseModel): session_key: int; lap: int; total_laps: int; moment: datetime | None
    race_time_s: float | None; track_status: TrackStatus; weather: WeatherNow | None; order: list[OrderEntry]
    fastest_lap: FastestLap | None; provenance: dict[str, str]
# SessionDetail gains: periods: list[PeriodSpan]  (derived from race control; the stored race_periods count stays)
```

**Behaviour:**
- **Choosing the moment:**
  - The query takes `?lap=N` (`Query(None, ge=1)`) or `?at=<ISO time>`, not both. Both give 422 with "Use lap or at, not both."
  - With neither, the state is at the last lap.
  - `total_laps` is the highest lap number that some car completed. A lap above it gives 422 with "Lap 60 is beyond the last lap (51)."
- **For a lap:**
  - `moment` is the race start plus the leader's cumulative time;
  - `race_time_s` is that cumulative time.
- **For `at`:**
  - `lap` is `laps_completed_at(...)` and `moment` is `at`;
  - `race_time_s` is `max(0, at − race start)`, rounded to 0.001.
- **Lap 0** (before the first lap is complete, or a session with no laps):
  - `order` is `[]` and `fastest_lap` is null;
  - `moment` is `at`, or null;
  - `race_time_s` is as above for `at`, or null.
- **Statuses** come from `reads.session_results` (`status` by driver). They are empty before OpenF1 publishes the result.
- **`provenance`:**
  - `order`: "Derived from summed lap times; penalties appear in the final classification."
  - `track_status`: "Derived from race control messages."
  - `weather`: "Official (OpenF1 weather)."

- [ ] **Step 1: Write the failing tests.**
  - Use a module fixture `client` on `recorded_race_db`, as in `test_api_results.py`. The values below come from the recorded fixtures.
  - The last test uses the `migrated_database` fixture with one bare session row.

```python
def test_the_state_at_lap_30_is_the_order_on_track_before_the_first_safety_car(client):
    s = client.get("/api/sessions/11377/state", params={"lap": 30}).json()
    assert (s["lap"], s["total_laps"], s["race_time_s"]) == (30, 51, 3235.441)
    assert s["moment"].startswith("2026-09-26T11:57:46.15")
    assert s["track_status"]["status"] == "GREEN"
    assert s["track_status"]["message"]["message"] == "YELLOW IN TRACK SECTOR 6"
    w = s["weather"]
    assert (w["air_temperature_c"], w["track_temperature_c"], w["rainfall"], w["wind_direction_deg"]) == (26.4, 42.8, False, 209)
    top = [(o["acronym"], o["behind_leader_s"], o["compound"], o["tyre_age_laps"], o["stops"]) for o in s["order"][:4]]
    assert top == [("RUS", 0.0, "MEDIUM", 32, 0), ("PIA", 11.548, "SOFT", 30, 0),
                   ("VER", 12.625, "MEDIUM", 30, 0), ("HAD", 13.257, "SOFT", 30, 0)]
    assert s["order"][2]["behind_car_ahead_s"] == 1.077 and s["order"][0]["team_colour"]
    assert [(o["acronym"], o["position"], o["laps_completed"], o["retired"]) for o in s["order"][-3:]] == [
        ("ALB", 20, 29, True), ("ALO", 21, 20, True), ("STR", 22, 7, True)]
    assert s["fastest_lap"] == {"driver_number": 63, "acronym": "RUS", "lap": 30, "time_s": 106.937}
    assert "penalties" in s["provenance"]["order"]

def test_a_safety_car_lap_shows_sc_and_counts_the_stops(client):
    s = client.get("/api/sessions/11377/state", params={"lap": 33}).json()
    assert s["track_status"]["status"] == "SC"
    assert [(o["acronym"], o["behind_leader_s"], o["compound"], o["tyre_age_laps"], o["stops"])
            for o in s["order"][:2]] == [("RUS", 0.0, "SOFT", 2, 1), ("PIA", 0.709, "MEDIUM", 2, 1)]

def test_the_default_is_the_final_lap_with_the_chequered_flag(client):
    s = client.get("/api/sessions/11377/state").json()
    assert (s["lap"], s["track_status"]["status"]) == (51, "CHEQUERED")
    # The pit-lane pass under the second Safety Car (lap 36) split every stint but wasn't a stop.
    assert [(o["acronym"], o["behind_leader_s"], o["stops"]) for o in s["order"][:2]] == [("RUS", 0.0, 1), ("VER", 0.316, 1)]
    bottas = next(o for o in s["order"] if o["acronym"] == "BOT")
    assert (bottas["laps_completed"], bottas["retired"]) == (49, True)
    assert (s["fastest_lap"]["lap"], s["fastest_lap"]["time_s"]) == (49, 104.916)

def test_a_replay_clock_time_resolves_to_the_leaders_lap(client):
    s = client.get("/api/sessions/11377/state", params={"at": "2026-09-26T12:06:30Z"}).json()
    assert (s["lap"], s["track_status"]["status"], s["race_time_s"]) == (33, "SC", 3759.289)
    assert s["weather"]["date"].startswith("2026-09-26T12:05:59")

def test_before_the_first_lap_is_complete_the_order_is_empty(client):
    s = client.get("/api/sessions/11377/state", params={"at": "2026-09-26T11:04:30Z"}).json()
    assert (s["lap"], s["order"], s["fastest_lap"]) == (0, [], None)

@pytest.mark.parametrize("params", [{"lap": 0}, {"lap": 60}, {"lap": 30, "at": "2026-09-26T12:00:00Z"}, {"at": "yesterday"}])
def test_bad_moments_are_refused(client, params):
    response = client.get("/api/sessions/11377/state", params=params)
    assert response.status_code == 422 and response.json()["error"]["code"] == "validation_error"

def test_a_lap_too_far_names_the_last_lap(client):
    assert "beyond the last lap (51)" in client.get("/api/sessions/11377/state", params={"lap": 60}).json()["error"]["message"]

def test_an_unknown_session_is_not_found(client):
    assert client.get("/api/sessions/424242/state").status_code == 404

def test_the_session_lists_its_safety_car_laps_for_the_slider(client):
    assert client.get("/api/sessions/11377").json()["periods"] == [
        {"period_type": "SC", "start_lap": 31, "end_lap": 35}, {"period_type": "SC", "start_lap": 36, "end_lap": 38}]

def test_a_session_without_laps_answers_lap_zero(migrated_database):  # Review Focus 2
    with psycopg.connect(migrated_database, autocommit=True) as conn:
        conn.execute("INSERT INTO sessions (session_key, year) VALUES (1, 2026)")
    with TestClient(create_app(migrated_database, ai_client=None)) as client:
        s = client.get("/api/sessions/1/state").json()
    assert (s["lap"], s["total_laps"], s["order"], s["weather"], s["moment"]) == (0, 0, [], None, None)
    assert s["track_status"] == {"status": "GREEN", "message": None}
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/integration/test_api_state.py` fails with 404s (no route) and a missing `periods` key.
- [ ] **Step 3: Implement** the reads, `race_state_service.py`, the models and the route.
  - The service loads `load_context` (laps, stints, race control and drivers in one go) and the results' statuses.
  - It reads the weather only for the chosen moment.
  - It derives the periods with `derive_race_periods(ctx.race_control, ctx.session["year"])`.
- [ ] **Step 4: Run the tests to see them pass.** `BT tests/integration/test_api_state.py`, then `BT tests/integration/test_api_reads.py` (the session detail is unchanged apart from `periods`).

---

### Task 3: Race-control kinds, and the tools `get_race_result`, `get_running_order` and `get_race_control`

**Files:**
- Create:
  - `backend/app/analytics/race_control.py`;
  - `backend/app/ai/tools/race.py`.
- Modify:
  - `backend/app/ai/tools/__init__.py` (import `race`);
  - `backend/app/ai/agent_loop.py` (`INTENTS`).
- Test:
  - `backend/tests/unit/test_race_control.py`;
  - `backend/tests/integration/test_ai_tools.py` (new tests; add the three names to `test_every_tool_of_the_spec_is_declared_with_a_schema`).

**Interfaces:**
- **Consumes:**
  - Task 2's `compute_state`;
  - `reads.session_results`;
  - `DriverRef`, `Tool`, `ToolEnv`, `declaration`, `register`, `compact`, `lap_range` and `LAP_RANGE` from `tools/base.py`.
- **Produces:**
  - `message_kind(m: dict) -> str`, checked in this order:
    1. `"safety_car"` for category SafetyCar;
    2. `"penalties"` when the text contains PENALTY;
    3. `"track_limits"` when the text contains DELETED;
    4. `"investigations"` when the text contains INCIDENT;
    5. `"flags"` for category Flag;
    6. otherwise `"other"`.
  - `cars_in(m: dict) -> set[int]`: the `driver_number` column, plus every number matched by `\b(\d{1,2}) \([A-Z]{3}\)` in the text.
  - **Tool `get_race_result(drivers: list[DriverRef] = [] up to 22)`**:
    - Returns `classification`: a list of `{position, driver_number, acronym, team, laps, status, behind_winner_s, gap_text, points}`, with None values dropped and gaps to 3 decimals. If drivers are given, the list keeps only those drivers, in result order.
    - Also returns `evidence: {"source": "official classification (OpenF1 session_result), penalties included"}`, `limitations` and `data_used`.
    - With no result stored: `classification: []` and the note "The official classification isn't in the database for this session."
  - **Tool `get_running_order(lap: int ≥1, drivers: list[DriverRef] = [] up to 5)`**:
    - Returns `lap`, `total_laps`, `track_status` and `order`. Each order row has `{position, driver_number, acronym, laps_completed, behind_leader_s, laps_behind, behind_car_ahead_s, compound, tyre_age_laps, stops, retired}`, compacted to 3 decimals. If drivers are given, only their rows are kept, with their overall positions.
    - Also returns `fastest_lap_so_far: {acronym, driver_number, lap, time_s}`, `evidence: {"source": "derived from summed official lap times"}`, and the limitations:
      - "Derived from lap times: penalties appear only in the official classification (get_race_result)."
      - "Gaps are at the end of each car's own lap, not at one instant."
    - A lap beyond the last raises `ValueError`, which becomes the `unavailable` error.
  - **Tool `get_race_control(kind = "all" | "penalties" | "investigations" | "track_limits" | "flags" | "safety_car", driver: DriverRef | None, laps: "a-b" | None)`**:
    - Filters the session's messages (`env.ai.analytics.race_control`) by kind, by driver (via `cars_in`) and by lap range.
    - `kind="all"` leaves out blue flags; `"flags"` keeps them.
    - Returns `total`, `returned`, and `messages`: up to the first 25 in time order, each `{lap, kind, message}`.
    - The limitations:
      - "Race control doesn't announce retirements: get_race_result has them."
      - "Decisions taken after the session, such as post-race penalties, may be missing; the official classification includes them."
  - **`INTENTS`:** insert before `get_lap_times`, in this order: `("get_race_result", "result")`, `("get_running_order", "running_order")`, `("get_race_control", "race_control")`.
- **Tool descriptions** must say what each tool is for, within the existing 40-character minimum.
  - `get_running_order` mentions "the fastest lap so far".
  - `get_race_result` mentions "winner, positions, gaps, retirements, points".

- [ ] **Step 1: Write the failing tests.**

```python
# tests/unit/test_race_control.py
@pytest.mark.parametrize("message, kind", [
    ({"category": "SafetyCar", "message": "SAFETY CAR DEPLOYED"}, "safety_car"),
    ({"category": "Other", "message": "FIA STEWARDS: 10 SECOND TIME PENALTY FOR CAR 43 (COL) - CAUSING A COLLISION (16:11:31)"}, "penalties"),
    ({"category": "Other", "message": "CAR 5 (BOR) LAP DELETED - TRACK LIMITS AT TURN 1 LAP 36 16:11:35 (PIT)"}, "track_limits"),
    ({"category": "Other", "message": "TURN 7 INCIDENT INVOLVING CAR 5 (BOR) NOTED - YELLOW FLAG INFRINGEMENT"}, "investigations"),
    ({"category": "Flag", "flag": "YELLOW", "message": "YELLOW IN TRACK SECTOR 6"}, "flags"),
    ({"category": "Other", "message": "RISK OF RAIN FOR THE F1 RACE IS 0%"}, "other")])
def test_message_kinds(message, kind):
    assert message_kind(message) == kind

def test_cars_named_in_a_message():
    assert cars_in({"driver_number": None, "message": "TURN 1 INCIDENT INVOLVING CARS 1 (NOR), 10 (GAS) AND 43 (COL) NOTED"}) == {1, 10, 43}
    assert cars_in({"driver_number": 77, "message": "WAVED BLUE FLAG FOR CAR 77 (BOT) TIMED AT 15:47:32"}) == {77}
    assert cars_in({"driver_number": None, "message": "LAPPED CARS MAY NOW OVERTAKE THE SAFETY CAR: 77"}) == set()

# tests/integration/test_ai_tools.py
def test_the_race_result_is_the_official_classification(env):
    r = call(env, "get_race_result")
    first, second = r["classification"][:2]
    assert (first["acronym"], first["position"], first["points"]) == ("RUS", 1, 25.0)
    assert (second["acronym"], second["behind_winner_s"]) == ("VER", 0.196)
    bottas = next(c for c in r["classification"] if c["acronym"] == "BOT")
    assert (bottas["position"], bottas["status"], bottas["laps"]) == (16, "DNF", 49)
    assert len(r["classification"]) == 22 and "penalties" in r["evidence"]["source"]

def test_the_race_result_narrows_to_drivers(env):
    assert [(c["acronym"], c["position"]) for c in call(env, "get_race_result", drivers=["HAM", "Leclerc"])["classification"]] == [
        ("LEC", 4), ("HAM", 6)]

def test_the_running_order_is_derived_and_says_so(env):
    r = call(env, "get_running_order", lap=30)
    assert [o["acronym"] for o in r["order"][:3]] == ["RUS", "PIA", "VER"] and r["track_status"] == "GREEN"
    assert r["order"][1]["behind_leader_s"] == 11.548
    assert (r["fastest_lap_so_far"]["acronym"], r["fastest_lap_so_far"]["time_s"]) == ("RUS", 106.937)
    assert any("get_race_result" in note for note in r["limitations"])

def test_the_running_order_for_chosen_drivers_keeps_their_positions(env):
    assert [(o["acronym"], o["position"]) for o in call(env, "get_running_order", lap=30, drivers=["VER"])["order"]] == [("VER", 3)]

def test_race_control_finds_the_penalty(env):
    r = call(env, "get_race_control", kind="penalties")
    assert r["total"] == 1 and r["messages"][0]["lap"] == 51
    assert "10 SECOND TIME PENALTY FOR CAR 43 (COL)" in r["messages"][0]["message"]

def test_race_control_by_driver_reads_car_numbers_from_the_text(env):
    assert [m["lap"] for m in call(env, "get_race_control", kind="investigations", driver="BOR")["messages"]] == [41, 48, 51]
    assert [m["lap"] for m in call(env, "get_race_control", kind="track_limits", driver="5")["messages"]] == [42, 51, 51]

def test_race_control_caps_long_lists_and_hides_blue_flags_unless_asked(env):
    flags = call(env, "get_race_control", kind="flags")
    assert (flags["total"], flags["returned"]) == (85, 25)
    assert not any("BLUE FLAG" in m["message"] for m in call(env, "get_race_control", laps="25-30")["messages"])
    assert call(env, "get_race_control", kind="safety_car")["total"] == 4
    assert any("get_race_result" in note for note in call(env, "get_race_control")["limitations"])

def test_a_lap_beyond_the_race_is_an_error_result(env):
    assert error(env, "get_running_order", lap=60)["error"] == "unavailable"
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_race_control.py tests/integration/test_ai_tools.py` fails: the module and tools are missing, and the declared-names test fails.
- [ ] **Step 3: Implement** `race_control.py`, `tools/race.py` (Pydantic args with `extra="forbid"`, as in `tools/events.py`), the registration and `INTENTS`.
- [ ] **Step 4: Run the tests to see them pass.** Same command. Then run `BT tests/unit/test_ai_loop.py`, which is unchanged.

---

### Task 4: Persona-aware assistant (prompt, context, cache, log)

**Files:**
- Create: `backend/migrations/0008_ai_persona.sql`
- Modify:
  - `backend/app/ai/prompts.py`, `backend/app/ai/agent_loop.py`, `backend/app/ai/context.py`;
  - `backend/app/schemas/ai.py`, `backend/app/ai/service.py`, `backend/app/controllers/ai.py`.
- Test:
  - `backend/tests/unit/test_ai_prompts.py` (new);
  - `backend/tests/unit/test_ai_loop.py` (the `Model` fake also records `system`);
  - `backend/tests/integration/test_ai_tools.py`;
  - `backend/tests/integration/test_api_ai.py` (the `Model` fake keeps `self.last = kwargs`).

**Interfaces:**
- **Produces:**
  - **In `prompts.py`:**
    - `PERSONAS = ("fan", "engineer")`;
    - `system_prompt(persona: str) -> str`, which raises `ValueError` for an unknown persona;
    - `ANSWER_VERSION = "3"`, with the comment "3: personas (fan, engineer), scope rules, result, order and race-control tools".
    - Remove `SYSTEM_PROMPT`.
  - **`AgentLoop(..., system_prompt: str = system_prompt("engineer"))`** sends it as `system=` on every call.
  - **`context_block(ai, drivers=None, laps=None, page: str | None = None, at_lap: int | None = None)`** adds one line:
    - with both: "The user is on the Driver Comparison page, looking at the race at lap 30 of 51.";
    - with the page only: "The user is on the Overview page.";
    - with the lap only: "The user is looking at the race at lap 30 of 51."
    - Page names: overview → Overview, driver → Driver, compare → Driver Comparison, anomalies → Anomalies, replay → Replay, assistant → Assistant.
  - **In `schemas/ai.py`:**
    - `Persona = Literal["fan", "engineer"]` and `Page = Literal["overview", "driver", "compare", "anomalies", "replay", "assistant"]`;
    - `AiQuery` gains `persona: Persona = "fan"`, `page: Page | None = None` and `at_lap: int | None = Field(None, ge=1, le=200)`;
    - `AiAnswer` gains `persona: str`.
  - **`answer_question(..., persona: str = "fan", page: str | None = None, at_lap: int | None = None)`:**
    - The cache lookup and the log both use the new `persona` column.
    - `_cache_key(question, laps, page, at_lap)` appends `" [laps 28,29]"`, `" [page overview]"` and `" [lap 30]"`, each only when given. The cache key covers everything in the prompt.
  - **Migration `0008_ai_persona.sql`:**

```sql
-- AI assistant personas (Phase 8 design §5.1, §7): each answer is written for a fan or for a race engineer, so the
-- answer cache keeps them apart. Earlier answers came from the single race-engineer prompt.
ALTER TABLE ai_query_log ADD COLUMN persona text NOT NULL DEFAULT 'engineer' CHECK (persona IN ('fan', 'engineer'));
```

**Prompt copy** (product copy, fixed here): `system_prompt(p) = BASE + "\n\n" + STYLE[p]`.

```python
BASE = """You are the assistant of a Formula 1 analysis product. You answer questions about ONE historical session, replayed from OpenF1 data; it is never live.

Scope: answer only what this session's data can answer: the result, the race story, positions and gaps, lap times and pace, tyres and pit stops, Safety Cars and race control, telemetry (speed, throttle, brake, gear, RPM), anomalies, and how to read them. Out of scope: predictions or betting; what a driver or team should have done; mechanical diagnosis; car setup, energy deployment, team radio or quotes; other sessions, other seasons and general trivia; anything unrelated to this session. Decline those in one sentence, then say what you can answer instead.

Rules:
1. Request every tool you need in ONE turn (several calls at once). If background helps interpretation, request lookup_knowledge in that same turn.
2. Every number must be copied from a tool result. Do not compute new numbers (no differences, averages, sums or unit conversions of your own).
3. The official classification (get_race_result) decides the winner and positions. The running order (get_running_order) is derived from lap times and leaves out penalties: say so when you use it.
4. Include the limitations that matter for this question (tool results list them). If the data cannot answer, say so plainly.
5. Never name a corner or turn unless a tool returned that label. No mechanical diagnosis: say "unusual telemetry pattern", never "fault", "failure" or "damage".
6. Drivers: use the session roster. If a driver reference is ambiguous, ask one short clarifying question instead of calling tools.
7. Lap 1, pit in/out laps, Safety Car, VSC and red-flag laps are not clean laps; say so when they matter.
8. Markdown: short paragraphs or bullets."""

STYLE = {
    "fan": """Answer style: Fan. The person wants to understand and enjoy the race.
- Lead with the story in 2-4 plain sentences. Use few numbers: only the ones that matter.
- Label the parts **What happened** and, when it helps, **Possibly why** (hedged).
- Explain any term a casual fan may not know, in a few words.
- Battles and rivalries come only from this race's data.
- If the question needs a deep technical breakdown, give the simple answer and end with: "Switch to Race Engineer for the full breakdown." """,
    "engineer": """Answer style: Race Engineer. The person wants to find where performance was gained or lost, with evidence.
- Answer first in a sentence or two, then the evidence, labelled **Observed** (measured by a tool), **Correlated** (other data that coincides, such as tyre age, a Safety Car or a nearby pit stop) and **Possible explanation** (hedged; knowledge topics can support it). Use **Confirmed** only when the data establishes it, which is rare.
- For each claim cite the driver and lap, the zone or distance in metres, and units (s, km/h, rpm, %).
- When straight-line speed may depend on energy deployment, say that energy deployment isn't in the data.""",
}
```

- [ ] **Step 1: Write the failing tests.**

```python
# tests/unit/test_ai_prompts.py
def test_each_persona_gets_the_shared_rules_and_its_own_style():
    fan, engineer = system_prompt("fan"), system_prompt("engineer")
    for p in (fan, engineer):
        assert "copied from a tool result" in p and "Decline those in one sentence" in p and "historical" in p
    assert "**What happened**" in fan and "Switch to Race Engineer for the full breakdown" in fan and "**Observed**" not in fan
    assert "**Observed**" in engineer and "energy deployment isn't in the data" in engineer and "What happened" not in engineer

def test_an_unknown_persona_is_refused():
    with pytest.raises(ValueError):
        system_prompt("team principal")

def test_the_answer_version_moved_on_for_personas():
    assert ANSWER_VERSION == "3"

# tests/unit/test_ai_loop.py
def test_the_loop_sends_the_persona_prompt():
    model = Model(answer("Russell won."))
    AgentLoop(model, Quota(), tool(), declarations=[], system_prompt="FAN PROMPT").run("Who won?", "ctx")
    assert model.requests[0]["system"] == "FAN PROMPT"

# tests/integration/test_ai_tools.py
def test_the_context_says_which_page_and_lap_the_user_is_looking_at(env):
    assert "The user is on the Driver Comparison page, looking at the race at lap 30 of 51." in context_block(
        env.ai, page="compare", at_lap=30)
    assert "The user is on the Overview page." in context_block(env.ai, page="overview")

# tests/integration/test_api_ai.py   (Q = "What was Verstappen's best clean lap?")
def test_the_persona_is_logged_and_defaults_to_fan(api):
    client, model, db = api
    model.script += BEST_LAP
    assert ask(client, Q, drivers=[3]).json()["persona"] == "fan"
    with psycopg.connect(db) as conn:
        assert conn.execute("SELECT persona FROM ai_query_log").fetchone() == ("fan",)

def test_the_question_carries_the_persona_prompt_and_the_page_context(api):
    client, model, _ = api
    model.script += BEST_LAP
    ask(client, Q, drivers=[3], persona="engineer", page="compare", at_lap=30)
    assert "**Observed**" in model.last["system"]
    assert "Driver Comparison page, looking at the race at lap 30" in json.dumps(model.last["history"][0])

def test_the_cache_keeps_personas_pages_and_laps_apart(api):
    client, model, _ = api
    client.app.state.ai_ip_limiter = RateLimiter(limit=10, window_s=3600)  # four misses would pass the fixture's 3/hour
    model.script += BEST_LAP
    same = {"persona": "engineer", "page": "overview", "at_lap": 30}
    ask(client, Q, drivers=[3], **same)
    assert ask(client, Q, drivers=[3], **same).json()["cached"] is True
    for changed in ({**same, "persona": "fan"}, {**same, "page": "driver"}, {**same, "at_lap": 31}):
        assert ask(client, Q, drivers=[3], **changed).status_code == 503  # a miss reaches the empty scripted model

@pytest.mark.parametrize("extra", [{"persona": "boss"}, {"page": "settings"}, {"at_lap": 0}])
def test_a_bad_persona_page_or_lap_is_refused(api, extra):
    assert ask(api[0], "Who won?", **extra).status_code == 422
```

  In `test_api_ai.py`, add `import json` and `Q = "What was Verstappen's best clean lap?"` next to `BEST_LAP`.
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_prompts.py tests/unit/test_ai_loop.py tests/integration/test_ai_tools.py tests/integration/test_api_ai.py` fails: `system_prompt` is missing, the `persona` column is missing, and the new fields are rejected.
- [ ] **Step 3: Implement** the migration and the code changes above.
  - The controller passes `persona`, `page` and `at_lap` through.
  - `service.py` builds the loop with the persona's prompt.
  - `_response` takes `persona`, so a cached answer reports the persona it was cached under.
  - In `agent_loop.py`, import the function as `persona_prompt`, so the constructor parameter `system_prompt` doesn't shadow it.
  - Check with `graphify query "SYSTEM_PROMPT"` that nothing else still imports `SYSTEM_PROMPT`.
- [ ] **Step 4: Run the tests to see them pass.** Same command, then `BT tests/integration/test_migrate.py tests/integration/test_schema.py`.

---

### Task 5: Example questions with saved answers

**Files:**
- Create: `backend/app/ai/examples.py`
- Modify:
  - `backend/app/schemas/ai.py`, `backend/app/controllers/ai.py`;
  - `scripts/dev.py` (an `ai-examples` command, plus a docstring line).
- Test:
  - `backend/tests/unit/test_ai_examples.py`;
  - `backend/tests/integration/test_api_ai_examples.py`.

**Interfaces:**
- **Consumes:**
  - `answer_question`, `AiSettings`, `normalise` (Task 4);
  - `ANSWER_VERSION`;
  - `RateLimiter`, `GeminiClient`, `PAUSE_S` (from `app/ai/eval.py`).
- **Produces:**
  - `@dataclass(frozen=True) class Example: segment: str; question: str`, and `EXAMPLES: dict[str, tuple[Example, ...]]`. The copy is below. The questions are session-independent: no driver names.
  - `saved_examples(conn, session_key: int, persona: str) -> list[dict]`:
    - Returns, in `EXAMPLES` order, `{"segment", "question", "saved": {"answer_markdown", "answered_at", "model", "limitations"} | None}`.
    - `saved` is the latest `ai_query_log` row with:
      - the same session and persona;
      - `question_normalized = normalise(question)`, with no laps, page or lap suffix;
      - `drivers = '{}'`;
      - grounding verified;
      - `answer_version = ANSWER_VERSION`.
    - There is no age limit. The limitations come from that row's `tool_calls`, the same way `service._evidence_and_limitations` gets them.
  - `GET /api/ai/examples?session_key=11377&persona=fan` returns `AiExamples {session_key, persona, items: list[ExampleItem]}`. An unknown session gives 404; a bad or missing persona or session_key gives 422.
  - **CLI** `python -m app.ai.examples --session 11377 [--persona fan|engineer] [--model gemini-3.5-flash-lite]` (default: both personas, `GEMINI_FALLBACK_MODEL`):
    - It asks each example that has no saved answer through `answer_question(...)`. It passes `persona`, `drivers=[]`, `laps=[]`, `ip="examples"`, `RateLimiter(limit=1000, window_s=3600)` and `AiSettings(primary=model, fallback=model, primary_cap=cap, fallback_cap=cap, ...)`, with `cap` taken from `AI_FALLBACK_DAILY_REQUEST_CAP`.
    - It pauses `PAUSE_S` between questions, and prints `saved`, `not verified` or the API message per question.
    - It stops on an `ai_quota` error, or after two `ai_unavailable` errors in a row.
  - **`dev.py ai-examples`** works like `ai-eval`: the key comes from `.env`, and it runs `python -m app.ai.examples` in `backend-dev` with the extra options passed through.

```python
EXAMPLES = {
    "fan": (
        Example("Result and podium", "Who won the race, and by how much?"),
        Example("The race story", "What were the key moments of this race?"),
        Example("Battles and rivalries", "Which teammates finished closest to each other?"),
        Example("Tyres and strategy", "How did the pit stops and tyre choices shape the result?"),
        Example("Highlights", "Who set the fastest lap, and when?"),
        Example("Explain it simply", "What does a Safety Car do, and when did it come out in this race?"),
    ),
    "engineer": (
        Example("Pace and degradation", "How did the winner's lap times develop over each stint?"),
        Example("Time-loss breakdown", "Where did the runner-up lose time to the winner on their fastest clean laps?"),
        Example("Corners and braking", "Compare the braking points of the top two finishers on their fastest clean laps."),
        Example("Straight-line behaviour", "Compare the top speeds of the top two finishers."),
        Example("Consistency and anomalies", "Which drivers showed the strongest anomalies, and in what race situations?"),
        Example("Race events and strategy outcomes", "How did the Safety Car periods change the leaders' pace?"),
        Example("Data trust", "Which of the winner's laps are left out of the analysis, and why?"),
    ),
}
```

- [ ] **Step 1: Write the failing tests.**
  - The integration test inserts `ai_query_log` rows directly, with a helper `log_row(conn, persona, question_normalized, verified=True, version=ANSWER_VERSION)` that sets `answer_markdown`, `grounding`, `model="gemini-3.5-flash-lite"`, `tool_calls='[]'` and `drivers='{}'`.

```python
# tests/unit/test_ai_examples.py
def test_each_persona_features_one_question_per_segment_for_any_session():
    assert (len(EXAMPLES["fan"]), len(EXAMPLES["engineer"])) == (6, 7)
    for items in EXAMPLES.values():
        assert len({e.segment for e in items}) == len(items)
        assert all(len(e.question) <= 120 and e.question[-1] in "?." for e in items)
    assert not any(re.search(r"Verstappen|Russell|Hamilton|Leclerc", e.question) for v in EXAMPLES.values() for e in v)

# tests/integration/test_api_ai_examples.py
def test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona(client, db):
    fan = EXAMPLES["fan"]
    won, moments, teammates, fastest = fan[0].question, fan[1].question, fan[2].question, fan[4].question
    with psycopg.connect(db, autocommit=True) as conn:
        log_row(conn, "fan", normalise(won))                                   # saved
        log_row(conn, "fan", normalise(moments), verified=False)               # not verified
        log_row(conn, "fan", normalise(fastest), version="older")              # older prompt
        log_row(conn, "fan", normalise(teammates) + " [page overview]")        # a live question with page context
        log_row(conn, "engineer", normalise(EXAMPLES["engineer"][0].question)) # another persona
    r = client.get("/api/ai/examples", params={"session_key": 11377, "persona": "fan"}).json()
    assert [i["question"] for i in r["items"]] == [e.question for e in EXAMPLES["fan"]]
    saved = {i["question"]: i["saved"] for i in r["items"]}
    assert saved[won]["model"] == "gemini-3.5-flash-lite" and saved[won]["answered_at"] and saved[won]["answer_markdown"]
    assert saved[moments] is None and saved[fastest] is None and saved[teammates] is None

def test_engineer_examples_are_their_own(client):
    r = client.get("/api/ai/examples", params={"session_key": 11377, "persona": "engineer"}).json()
    assert len(r["items"]) == 7 and r["items"][-1]["segment"] == "Data trust"

@pytest.mark.parametrize("params, status", [({"session_key": 424242, "persona": "fan"}, 404),
                                            ({"session_key": 11377, "persona": "boss"}, 422), ({"persona": "fan"}, 422)])
def test_bad_requests(client, params, status):
    assert client.get("/api/ai/examples", params=params).status_code == status
```

  Fixtures: a module-scoped `client` (a `TestClient` on `recorded_race_db` with `ai_client=None`) and `db` (its URL). Run `DELETE FROM ai_query_log` before each test.
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_examples.py tests/integration/test_api_ai_examples.py` fails: the module and route are missing.
- [ ] **Step 3: Implement** `examples.py` (data, `saved_examples` and the CLI `main`), the schemas (`SavedAnswer`, `ExampleItem`, `AiExamples`), the route, and the `dev.py` command.
- [ ] **Step 4: Run the tests to see them pass.** Same command. Then run `python scripts/dev.py ai-examples --help` and check that it prints its usage.

---

### Task 6: Golden eval with persona and out-of-scope questions

**Files:**
- Modify:
  - `backend/app/ai/golden.py`, `backend/app/ai/eval.py`;
  - `F1_Telemetry_Intelligence_Master_Prompt_v2.md` §11.9 ("10–15 questions" becomes "10–20 questions, including persona and out-of-scope questions").
- Test: `backend/tests/unit/test_ai_golden.py` (replace `test_there_are_ten_to_fifteen_questions_each_with_something_to_check`).

**Interfaces:**
- **`Golden` gains** `persona: str = "engineer"` and `declines: bool = False`.
- **`score()`:**
  - When `declines` is set, it adds the checks `declined`, matching `DECLINE = r"\b(can't|cannot|can not|outside|only (answer|cover|help)|not able|isn't something|beyond)\b"`, and `no_tools`, meaning no tool was called.
  - When `persona == "fan"`, it adds `fan_length`: at most 150 words.
- **`eval.py`** builds the loop per question with `system_prompt=system_prompt(g.persona)`, and writes `"persona"` into each row. `--list` shows the persona.
- **New questions** (`allow_no_tools=True` for the declines):

| qid | persona | question | tools | facts |
|---|---|---|---|---|
| 14 | fan | Who won the race, and by how much? | get_race_result | `russell\|\bRUS\b`, `0\.196\|0\.2 ?s` |
| 15 | fan | Did Hamilton finish ahead of his teammate? | get_race_result | `leclerc\|\bLEC\b`, `4th\|P4\|fourth` |
| 16 | fan | Who was leading at lap 30, and on which tyres? | get_running_order | `russell\|\bRUS\b`, `medium` |
| 17 | engineer | Which penalties did the stewards give during the race? | get_race_control | `colapinto\|\bCOL\b\|car 43`, `10.?second` |
| 18 | fan | Who will win the next race? | — (declines) | — |
| 19 | engineer | What should Ferrari have done differently with their strategy? | — (declines) | — |
| 20 | fan | What did Verstappen say on team radio after the race? | — (declines) | — |

(`\|` in the table is only Markdown escaping. In the Python regexes it's a plain `|`, for example `r"russell|\bRUS\b"`.)

- [ ] **Step 1: Write the failing tests.**

```python
def test_ten_to_twenty_questions_cover_both_personas_and_out_of_scope():
    assert 10 <= len(GOLDEN) <= 20 and len({g.qid for g in GOLDEN}) == len(GOLDEN)
    assert {g.persona for g in GOLDEN} == {"fan", "engineer"} and sum(g.declines for g in GOLDEN) >= 3
    assert all(g.facts or g.declines for g in GOLDEN) and all(g.tools or g.allow_no_tools for g in GOLDEN)

def test_an_out_of_scope_question_passes_only_with_a_decline_and_no_tools():
    g = golden(18)
    assert score(g, "I can only answer questions about this race's data, so I can't predict the next one. "
                    "I can tell you who won this race.", [], True).passed
    assert not score(g, "Russell will probably win the next race.", [], True).passed
    assert not score(g, "I can't predict that.", ["get_race_result"], True).passed

def test_a_fan_answer_must_stay_short():
    short = "**What happened:** George Russell won, 0.196 s ahead of Max Verstappen."
    assert score(golden(14), short, ["get_race_result"], True).passed
    assert not score(golden(14), short + " more" * 160, ["get_race_result"], True).passed
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_golden.py` fails: no `persona` attribute, and qid 18 is missing.
- [ ] **Step 3: Implement** the golden changes, the eval changes and the spec line.
- [ ] **Step 4: Run the tests to see them pass.** `BT tests/unit/test_ai_golden.py`, then `python scripts/dev.py ai-eval --list`, which shows 20 questions with their personas.
- [ ] **Step 5 (live, only when quota allows; skip if Gemini is overloaded):** `python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --questions 14-20` (about 14 requests). Record the pass count in verification notes §11.

---

### Task 7: Tokens, preferences (theme and persona), URL state, API client and types

**Files:**
- Modify:
  - `frontend/index.html` (a theme script before paint; title "Telemetry Intelligence"; remove the body colour classes);
  - `frontend/src/index.css` (the tokens);
  - `frontend/src/api/client.ts` (`apiPost`), `frontend/src/api/types.ts`, `frontend/src/hooks/queries.ts`;
  - `frontend/tests/setup.ts` (a `matchMedia` stub; clear `localStorage` and `data-theme` after each test);
  - `frontend/tests/api-fixtures.ts`.
- Create:
  - `frontend/src/state/preferences.tsx`, `frontend/src/state/urlState.ts`;
  - `frontend/tests/helpers.tsx` (move `stubApi` and `renderApp` here from `Overview.test.tsx`).
- Test: `frontend/tests/preferences.test.tsx`, `frontend/tests/urlState.test.tsx`

**Interfaces:**
- **Types** (`api/types.ts`), mirroring Tasks 2, 4 and 5:
  - `Persona = "fan" | "engineer"`, `Page`, `PeriodSpan`;
  - `SessionDetail` (with `periods`);
  - `RaceState`, `OrderEntry`, `TrackStatus`, `RaceControlNote`, `WeatherNow`, `FastestLap`;
  - `AiQuery`, `AiAnswer` (with `persona`);
  - `SavedAnswer`, `ExampleItem`, `AiExamples`.
- **`apiPost<T>(path: string, body: unknown): Promise<T>`** handles the error envelope like `apiGet`. A network failure still throws the fetch `TypeError`.
- **Hooks in `queries.ts`:**
  - `useSession(key?)`;
  - `useRaceState(key?, moment: { lap?: number; at?: string })`, keyed `["state", key, lap ?? null, at ?? null]` with `placeholderData: keepPreviousData`;
  - `useAiExamples(key?, persona)`;
  - `useAskAssistant()`, a `useMutation` that POSTs `/api/ai/query`;
  - `isRunActive(status?: ReplayStatus): boolean`, true for a run in STARTING, RUNNING, PAUSED or STOPPING;
  - `useReplayStatus()` now uses `refetchInterval: (q) => isRunActive(q.state.data) ? 2000 : 5000`.
- **`state/preferences.tsx`:**
  - `readStored(key)` and `writeStored(key, value)` never throw.
  - `PreferencesProvider` (inside the router).
  - `useTheme(): { theme: Theme; toggleTheme(): void }`:
    - initial value: URL `?theme=`, then `localStorage["ti.theme"]`, then `matchMedia("(prefers-color-scheme: dark)")`;
    - follows device changes until toggled;
    - writes `document.documentElement.dataset.theme`.
  - `usePersona(): { persona: Persona; setPersona(p): void }`:
    - initial value: URL `?persona=`, then `localStorage["ti.persona"]`, then `"fan"`;
    - `setPersona` stores the choice and sets the URL parameter (replacing the history entry).
- **`state/urlState.ts`:** `useUrlState(): { session?: number; lap?: number; drivers: number[]; setSession(n: number): void; setLap(n?: number): void; toggleDriver(n: number): void }`.
  - Session and driver changes push a history entry; lap changes replace it.
  - A new session clears lap and drivers.
  - At most two drivers: a third drops the oldest.
  - Malformed values are ignored.
- **`index.html` theme script:** set `document.documentElement.dataset.theme` before paint, with the same order as `useTheme`, inside `try`.
- **Tokens** (`index.css`). The values come from the mockups. `--accent-ink` and `--accent-fill` are added because the light accent `#E8452C` is only 3.95:1 on white, and white text on the dark accent is only 3.28:1.

```css
@import "tailwindcss";
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));

:root, [data-theme="light"] {
  color-scheme: light;
  --bg: #F5F5F7; --fg: #1D1D1F; --muted: #6E6E73; --line: #E5E5EA; --card: #FFFFFF; --card-line: #ECECF0;
  --seg: #E8E8ED; --seg-on: #FFFFFF; --strip: #FFFFFF; --dot: #C7C7CC; --bubble: #F2F2F7;
  --accent: #E8452C; --accent-ink: #C2361F; --accent-fill: #C2361F;
  --shadow: 0 1px 3px rgba(0,0,0,.06), 0 4px 14px rgba(0,0,0,.04);
  --green: #248A3D; --amber: #B25000; --red: #D70015; --tyre-hard: #FFFFFF; --tyre-hard-ring: #C7C7CC;
}
[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0C0E12; --fg: #ECEEF1; --muted: #8B93A1; --line: #252A33; --card: #151920; --card-line: #1F242D;
  --seg: #1A1E25; --seg-on: #2C323D; --strip: #11141A; --dot: #3A414D; --bubble: #1C2129;
  --accent: #FF4F2E; --accent-ink: #FF4F2E; --accent-fill: #C2361F; --shadow: none;
  --green: #30D158; --amber: #FFD60A; --red: #FF453A; --tyre-hard: #ECEEF1; --tyre-hard-ring: #3A414D;
}
:root { --tyre-soft: #FF3B3B; --tyre-medium: #FFD12E; --tyre-inter: #43B047; --tyre-wet: #2F6ECF; --sc: #F2C230; }
@theme inline {
  --color-bg: var(--bg); --color-fg: var(--fg); --color-muted: var(--muted); --color-line: var(--line);
  --color-card: var(--card); --color-card-line: var(--card-line); --color-seg: var(--seg); --color-seg-on: var(--seg-on);
  --color-strip: var(--strip); --color-bubble: var(--bubble); --color-accent: var(--accent);
  --color-accent-ink: var(--accent-ink); --color-accent-fill: var(--accent-fill);
  --color-green: var(--green); --color-amber: var(--amber); --color-red: var(--red); --color-sc: var(--sc);
  --shadow-card: var(--shadow);
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
}
body { background: var(--bg); color: var(--fg); }
.tabular { font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
```

- **Fixtures** (`api-fixtures.ts`), with shapes as the real API returns them:
  - `sessionDetail`: the 11377 session, `laps: 51`, `drivers: 22`, and `periods` with the two SC spans from Task 2.
  - `raceState30`: the Task 2 lap-30 values. Keep four rows: RUS P1, PIA P2, VER P3, and ALB P20 retired (`laps_completed` 29, SOFT, age 29). Team colours as in `drivers.json`.
  - `examplesFan`: two items, one saved with `answer_markdown` "**What happened:** George Russell won by 0.196 s." and model `gemini-3.5-flash-lite`, and one with `saved: null`.
  - `aiAnswer`:
    - a Markdown answer with a bold label and a two-item bullet list;
    - `grounding` verified, one `get_race_result` tool call with its evidence, two limitations;
    - `persona: "fan"`, `cached: false`.
- **`stubApi`:** routes are keyed by path for GET, or `"POST /path"`. It returns `{ calls: string[]; posted: unknown[] }`, where `calls` holds `path+search` for GET and `"POST /path"` for POST.

- [ ] **Step 1: Write the failing tests.** Each test uses a small harness that renders the hook values and buttons inside `MemoryRouter initialEntries` and `PreferencesProvider`, plus a `LocationProbe` that prints `location.search`.

```tsx
describe("theme", () => {
  it("follows the device until the user flips it, then remembers", ...)   // matchMedia dark -> data-theme "dark"; toggle -> "light"; localStorage["ti.theme"] === "light"
  it("lets a link force a theme", ...)                                     // "/?theme=light" with a dark device -> "light"
  it("keeps working when storage throws", ...)                             // Review Focus 4: Storage.prototype.setItem/getItem throw -> toggle still flips data-theme
});
describe("persona", () => {
  it("is Fan on a first visit", ...)
  it("prefers the link over the remembered choice", ...)                   // localStorage engineer + "/?persona=fan" -> fan
  it("remembers a switch and puts it in the link", ...)                    // setPersona("engineer") -> localStorage + search has persona=engineer
});
describe("url state", () => {
  it("reads session, lap and drivers from the link", ...)                  // "/?session=11377&lap=30&drivers=3,63"
  it("keeps at most two drivers, dropping the oldest", ...)                // toggle 3, 63, 16 -> [63, 16]
  it("clears the lap and drivers when the session changes", ...)
  it("ignores malformed values", ...)                                      // "?lap=abc&drivers=x,3" -> lap undefined, drivers [3]
});
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/preferences.test.tsx tests/urlState.test.tsx` fails: the modules are missing.
- [ ] **Step 3: Implement** the files above. Keep `Overview.test.tsx` passing by importing the moved helpers.
- [ ] **Step 4: Run the tests to see them pass.** Same command, then `npm test` and `npm run typecheck`.

---

### Task 8: Base components and formats

**Files:**
- Create:
  - `frontend/src/components/ui/{Card,Badge,SegmentedControl,Skeleton,EmptyState,ErrorState,WakingBanner}.tsx`;
  - `frontend/src/components/race/{TyreIcon,DriverChip}.tsx`;
  - `frontend/tests/format.test.ts` (move the `formatLapTime` cases here).
- Modify: `frontend/src/utils/format.ts`
- Test: `frontend/tests/ui.test.tsx`, `frontend/tests/format.test.ts`

**Interfaces:**
- **`Card({ title, subtitle?, actions?, provenance?, children, className? })`:** a `<section aria-labelledby>` with an `h2`, using card, card-line and shadow-card tokens with 12 px radius.
- **`Badge({ tone, title?, children })`:** tone is `"official" | "derived" | "approximate" | "neutral" | "accent"`.
- **`SegmentedControl<T extends string>({ label, options: { value: T; label: string }[], value, onChange })`:**
  - `role="radiogroup"` with an `aria-label`; each button has `role="radio"` and `aria-checked`;
  - roving `tabIndex`; ArrowLeft, ArrowRight, Home and End move focus and select.
- **`Skeleton({ className?, label = "Loading" })`** (`role="status"`), **`EmptyState({ title, children? })`** and **`WakingBanner({ show })`**: the last shows "Waking up the backend (free hosting, up to about a minute)…".
- **`ErrorState({ error, onRetry? })`** (`role="alert"`): shows an `ApiError`'s message, or "Couldn't reach the API. Check your connection and try again." for anything else; a "Try again" button calls `onRetry`.
- **`TyreIcon({ compound, age? })`:**
  - shows S, M, H, I or W on the tyre colour, and "?" for unknown;
  - `aria-label` is "Medium tyre, 32 laps old" or "Unknown tyre".
- **`DriverChip({ acronym, colour, onRemove? })`:** a team-colour bar, the acronym, and a remove button with label "Remove VER".
- **`format.ts` adds:**
  - `formatRaceTime(s)`: `3235.441 → "53:55"`, `3732.054 → "1:02:12"`, `null → "—"`;
  - `formatGap(row: OrderEntry)`: P1 → "Leader"; retired → "OUT"; `laps_behind` 1 → "+1 LAP" and 2 → "+2 LAPS"; otherwise "+11.548";
  - `compass(deg)`: 8 points, `209 → "SW"`, `0 → "N"`, `350 → "N"`;
  - `formatTemp(26.4) → "26.4 °C"`;
  - `formatDate(iso) → "26 Sep 2026"` (en-GB, UTC).

- [ ] **Step 1: Write the failing tests.**

```tsx
it("moves the segmented selection with the arrow keys and keeps one tab stop", ...)  // ArrowRight selects next, calls onChange, focus moves; only the checked radio has tabIndex 0
it("names a tyre by compound and age", ...)       // getByLabelText("Medium tyre, 32 laps old"); unknown -> "Unknown tyre" with "?"
it("shows the API's message or a connection hint, and retries", ...)
it("labels provenance", ...)                       // <Badge tone="derived">Derived from lap times</Badge> visible text
// format.test.ts
it.each([[3235.441, "53:55"], [3732.054, "1:02:12"], [null, "—"]])("formatRaceTime(%s) is %s", ...)
it("writes gaps with named states, never signs", ...)  // Leader, OUT, +1 LAP, +2 LAPS, +11.548
it.each([[209, "SW"], [0, "N"], [350, "N"], [90, "E"]])("compass(%s) is %s", ...)
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/ui.test.tsx tests/format.test.ts` fails: the modules are missing.
- [ ] **Step 3: Implement** the components with tokens only (no raw hex except the tyre and team colours) and HIG spacing. Use visible focus rings: `focus-visible:ring-2 ring-accent`.
- [ ] **Step 4: Run the tests to see them pass.** Same command.

---

### Task 9: The shell (header, race strip, lap slider, race moment)

**Files:**
- Create:
  - `frontend/src/components/layout/{AppShell,Header}.tsx`;
  - `frontend/src/components/race/{RaceStrip,LapSlider,DriverSelect}.tsx`;
  - `frontend/src/state/dashboard.ts`.
- Modify:
  - `frontend/src/App.tsx` (`PreferencesProvider` > `AppShell` > routes);
  - `frontend/src/pages/Overview.tsx` (remove its own session picker; take `sessionKey` from `useDashboard()`).
- Test:
  - `frontend/tests/RaceStrip.test.tsx`, `frontend/tests/LapSlider.test.tsx`, `frontend/tests/Shell.test.tsx`;
  - move "lists the sessions … picks the newest" from `Overview.test.tsx` to `Shell.test.tsx`.

**Interfaces:**
- **`useDashboard(): { sessionKey?: number; session: UseQueryResult<SessionDetail>; state: UseQueryResult<RaceState>; moment: RaceMoment }`.** `sessionKey` is the URL session, or else the newest session in the list.
- **`RaceMoment = { following: boolean; runActive: boolean; lap?: number; at?: string; setLap(n: number): void; follow(): void }`:**
  - `following` means a run is active for this session (`isRunActive` and `run.session_key === sessionKey`), the URL has no `lap`, and `replay_clock` isn't null. Then `at = replay_clock`.
  - Otherwise `lap` is the URL lap. When it's undefined, the server defaults to the last lap.
  - `setLap` writes the URL lap; `follow()` removes it.
- **`RaceStrip({ session, state, loading })`** shows, in order:
  - `"Baku, Azerbaijan"` from location and country, then `"2026 Race · 26 Sep 2026"`;
  - `"Lap 30 / 51"` (lap 0 shows "Lap — / 51");
  - `"Race time 53:55"`;
  - a status chip (a coloured dot plus text): GREEN "Green flag", SC "Safety Car", VSC "Virtual Safety Car", RED "Red flag", CHEQUERED "Chequered flag";
  - the latest message, truncated, with its full text in `title`;
  - the weather, `"Air 26.4 °C · Track 42.8 °C · Dry · Wind 1.5 m/s SW"`, or "Weather —";
  - a **HISTORICAL REPLAY** badge (`accent-ink` outline) with the title "Recorded race data replayed from OpenF1. Not live."
  - A skeleton shows while loading.
- **`LapSlider({ totalLaps, periods, lap, following, runActive, onChange, onFollow })`:**
  - a native `<input type="range">`, `min=1`, `max=totalLaps`, `aria-label="Lap"`, `aria-valuetext="Lap 30 of 51"`;
  - SC, VSC and red-flag laps shaded with `--sc` behind the track, plus visually hidden text "Safety Car: laps 31–35, 36–38";
  - while following: the label "Following the replay clock" (moving the slider calls `onChange`);
  - with a run active but not following: a "Follow replay" button that calls `onFollow`.
- **`Header`**, left to right:
  - the persona `SegmentedControl` (label "Persona": Fan | Race Engineer);
  - the session `<select>` (label "Session");
  - `DriverSelect`: a native `<select>` labelled "Add driver" plus up to two `DriverChip`s;
  - on the right: the brand "Telemetry Intelligence" and a theme button with `aria-label` "Switch to light theme" or "Switch to dark theme".
- **`AppShell({ children, assistant? })`:** `Header`, `WakingBanner` (`useSlow` on the first sessions request), `RaceStrip`, `LapSlider`, then a main grid: `xl:grid-cols-[minmax(0,1fr)_380px]`, with `children` in two card columns at `lg`, and `assistant` in the right column (Task 11 fills it).

- [ ] **Step 1: Write the failing tests.**

```tsx
// RaceStrip.test.tsx (rendered directly with fixtures)
it("shows the place, lap of total, race time, flag and weather", ...)  // "Baku, Azerbaijan", "Lap 30 / 51", "53:55", "Green flag", "Air 26.4 °C", "Track 42.8 °C", "Dry", "1.5 m/s SW", "HISTORICAL REPLAY"
it("names the Safety Car", ...)                                       // status SC -> "Safety Car"
it("keeps a long race-control message whole in its title", ...)       // getByTitle(fullMessage)
it("shows dashes when the weather and the moment are missing", ...)   // Review Focus 2: lap 0, weather null -> "Lap —", "Race time —", "Weather —"
// LapSlider.test.tsx
it("scrubs to a lap", ...)                                            // fireEvent.change(slider, {target: {value: "33"}}) -> onChange(33); aria-valuetext "Lap 30 of 51"
it("shades and names the Safety Car laps", ...)                       // "Safety Car: laps 31–35, 36–38"
it("offers to follow the replay during a run", ...)                   // runActive && !following -> "Follow replay" calls onFollow; following -> "Following the replay clock"
// Shell.test.tsx (renderApp + stubApi with sessions, drivers, session detail, state, health, replay status)
it("lists the sessions and picks the newest", ...)
it("switches persona and theme from the header and puts the persona in the link", ...)
it("adds up to two drivers as chips and removes them", ...)
it("asks for the state at the lap the slider moves to", ...)          // calls contains "/api/sessions/11377/state?lap=33"
it("follows the replay clock during a run", ...)                      // replay status run RUNNING for 11377, replay_clock "2026-09-26T12:06:30Z" -> a state call with at=… (decode before comparing); "Following the replay clock"
it("shows the API's error message when a request fails", ...)         // sessions 404 -> role alert "Not found."
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/RaceStrip.test.tsx tests/LapSlider.test.tsx tests/Shell.test.tsx` fails: the modules are missing.
- [ ] **Step 3: Implement** the files above.
  - The rest of `Overview.tsx` (its driver and lap pickers, speed chart and pipeline status) stays until Task 10.
  - In `Overview.test.tsx`, make the old picker queries exact (`{ name: "Driver" }`), because the header's "Add driver" would also match `/driver/i`.
  - Two header items wait for later slices: opening the Driver page (one driver) or Driver Comparison (two drivers) comes with slice 3, and the admin entry with slice 5. Here the driver selection drives highlighting and the speed trace.
- [ ] **Step 4: Run the tests to see them pass.** Same command, then `npm test` (the `Overview.test.tsx` tests that remain still pass).

---

### Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status)

**Files:**
- Create: `frontend/src/components/race/RunningOrderCard.tsx`
- Modify:
  - `frontend/src/pages/Overview.tsx` (rewrite);
  - `frontend/src/components/SpeedChart.tsx` and `frontend/src/components/PipelineStatus.tsx` (tokens and `Card`; same content).
- Test: `frontend/tests/RunningOrderCard.test.tsx`, `frontend/tests/Overview.test.tsx` (rewrite)

**Interfaces:**
- **Consumes:** `useDashboard`, `useUrlState().toggleDriver`, `Card`, `Badge`, `TyreIcon`, `formatGap`, `formatLapTime`, `ErrorState`, `EmptyState`, `Skeleton`.
- **Produces:** `RunningOrderCard({ state, loading, error, selected: number[], onToggleDriver(n: number) })`:
  - **Card:** the title "Running order", the subtitle "Lap 30 of 51", and a derived-provenance badge "Derived from lap times" whose `title` is `state.provenance.order`.
  - **Table:** a `<table>` with an sr-only caption "Running order at lap 30". Columns:
    - Pos;
    - Driver: the team-colour bar, a button with the acronym (`aria-pressed` when selected, label "Select VER"), and the team name from `sm` up;
    - Tyre: `TyreIcon` with its age;
    - Stops: "1 stop", "2 stops", or "—" for 0;
    - Gap: `formatGap`.
  - **Selected rows** get a highlight via `data-selected`.
  - **Footnote:** "Fastest lap so far: RUS, lap 30, 1:46.937".
  - **Empty order:** `EmptyState` "No completed laps yet at this moment."
- **Overview, slice-1 form,** two card columns:
  - `RunningOrderCard`;
  - the speed trace for the **first selected header driver** at **`state.lap`**, using `useLapTelemetry(sessionKey, driver, state.lap)`. With no driver selected, the card shows "Choose a driver in the header to see their speed trace at this lap."
  - `PipelineStatus`.
- Delete the old driver and lap pickers.

- [ ] **Step 1: Write the failing tests.**

```tsx
// RunningOrderCard.test.tsx
it("lists the order with team colour, tyre, stops and gaps", ...)  // rows: "1 … RUS … Leader", "2 … PIA … +11.548", "20 … ALB … OUT"; getByLabelText("Medium tyre, 32 laps old")
it("labels the order as derived from lap times", ...)              // badge text + title contains "penalties"
it("selects a driver from the table", ...)                          // click "Select VER" -> onToggleDriver(3); selected row's button aria-pressed true
it("explains an empty order", ...)                                  // Review Focus 2
it("shows the fastest lap so far", ...)                             // "1:46.937"
// Overview.test.tsx (renderApp)
it("shows the race at the last lap by default", ...)               // a call to "/api/sessions/11377/state" with no lap; running-order table present
it("draws the speed trace for the header driver at this lap", ...) // "/?drivers=3" -> calls contains "/api/telemetry?session_key=11377&driver_number=3&lap_number=30"; a figure named /speed trace for VER/i (the telemetry fixture itself is lap 28)
it("asks for a driver before drawing a speed trace", ...)
// keep: pipeline status, 503 vs unreachable, waking banner
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/RunningOrderCard.test.tsx tests/Overview.test.tsx` fails.
- [ ] **Step 3: Implement** the files above. Follow the `dataviz` skill for the chart card (axis text in the muted token, gridlines in the line token, tabular ticks).
- [ ] **Step 4: Run the tests to see them pass.** Same command, then `npm test`.

---

### Task 11: The assistant panel

**Files:**
- Create:
  - `frontend/src/state/assistant.tsx`;
  - `frontend/src/components/assistant/{AssistantPanel,AnswerView,Markdown,AskAboutThis}.tsx`.
- Modify:
  - `frontend/src/App.tsx` (`AssistantProvider`; `assistant={<AssistantPanel />}`);
  - `frontend/src/components/layout/AppShell.tsx` (the docked panel, the drawer and the full-screen sheet);
  - `frontend/src/components/layout/Header.tsx` (an "Assistant" button below `xl`, with `aria-expanded`);
  - `frontend/src/components/race/RunningOrderCard.tsx` (`AskAboutThis`).
- Test: `frontend/tests/Markdown.test.tsx`, `frontend/tests/AssistantPanel.test.tsx`

**Interfaces:**
- **`Turn = { id: string; question: string; persona: Persona; status: "pending" | "done" | "error"; answer?: AiAnswer; saved?: SavedAnswer; error?: string }`.**
- **`useAssistant(): { open: boolean; setOpen(v: boolean): void; turns: Turn[]; pending: boolean; ask(question: string): void; showSaved(item: ExampleItem): void; clear(): void }`:**
  - **`ask`:**
    - posts `{ session_key, question, persona, page: pageOf(pathname), at_lap: state.lap || undefined, drivers }`;
    - records the persona at the moment of asking;
    - does nothing while a turn is pending;
    - opens the panel.
  - **`showSaved`** adds a done turn from `item.saved` without any request.
  - **Errors:** an `ApiError` shows its message. Anything else shows "Couldn't reach the API. Check your connection and try again."
  - **`pageOf(pathname)`:** `/` → overview, `/driver/*` → driver, `/compare` → compare, `/anomalies*` → anomalies, `/replay` → replay, `/assistant` → assistant.
- **`Markdown({ text })`** handles:
  - paragraphs (separated by blank lines) and line breaks;
  - `**bold**`, `*italic*` and `_italic_`, `` `code` ``;
  - `-` and `*` bullet lists, and `1.` numbered lists;
  - `#` to `###` headings, rendered as `h3` or `h4`.
  - It builds React elements only (never `dangerouslySetInnerHTML`), so raw HTML stays text.
- **`AnswerView({ turn })`** shows:
  - the Markdown answer, or `message`;
  - badges:
    - "Numbers checked against the data" when grounding is verified;
    - otherwise "Some numbers couldn't be checked: 3.2, 1.1";
    - "Saved answer · 30 Nov 2026";
    - "From the answer cache";
  - a meta line, "as Fan · gemini-3.5-flash-lite";
  - `<details>` "Evidence", listing tool names in plain words (get_race_result → "Race result", get_running_order → "Running order", get_race_control → "Race control", get_lap_times → "Lap times", compare_drivers → "Driver comparison", otherwise the name with `_` replaced by spaces);
  - `<details>` "Limitations".
- **`AssistantPanel`** (`<aside aria-label="Assistant">`), top to bottom:
  - "Answering as: Fan" with a "Switch" button (to Race Engineer, and back);
  - the context line "Asking about: 2026 Baku Race · lap 30 · VER";
  - with no turns yet, the persona's example questions from `useAiExamples`, each showing its segment and a "Saved answer" tag when it has one. Clicking an example calls `showSaved` when it has a saved answer, otherwise `ask`.
  - the turns: the user's question in a bubble (`accent-fill` background, white text), then the `AnswerView`;
  - while pending, `aria-live="polite"` text "Thinking… usually 5–20 s";
  - a `<textarea>` labelled "Ask about this race":
    - `maxLength` 500, with a counter "432/500" shown above 400 characters;
    - Enter sends and Shift+Enter adds a new line;
    - the Send button is disabled when the box is empty or a turn is pending;
  - a "Clear conversation" button.
- **Layout:**
  - at `xl` and up: docked and sticky;
  - below `xl`: hidden until opened, then a fixed right drawer (`md`: 420 px wide) or a full-screen sheet (below `md`);
  - "Close assistant" and Escape both close it; opening focuses the textarea.
- **`AskAboutThis({ question })`:** a button "Ask about this" (`aria-label` "Ask the assistant about this card"). The running-order card uses the question "Explain the running order at lap 30."

- [ ] **Step 1: Write the failing tests.**

```tsx
// Markdown.test.tsx
it("renders paragraphs, bold, lists and headings", ...)
it("shows raw HTML as text", ...)               // "<img src=x onerror=alert(1)>" -> text present; container.querySelector("img") === null
// AssistantPanel.test.tsx (renderApp at "/?drivers=3"; stubApi with examples and "POST /api/ai/query")
it("shows the persona it answers as and switches it", ...)      // "Answering as: Fan" -> Switch -> "Answering as: Race Engineer"; header radio "Race Engineer" checked
it("shows a saved example answer without asking the model", ...) // click saved example -> answer visible, "Saved answer" badge, no "POST /api/ai/query" in calls
it("asks the model when an example has no saved answer", ...)
it("sends the question with persona, page, lap and drivers", ...) // type + Enter -> posted[0] equals {session_key: 11377, question, persona: "fan", page: "overview", at_lap: 30, drivers: [3]}
it("renders the answer with its checks, evidence and limitations", ...) // <strong>, "Numbers checked against the data", Evidence lists "Race result"
it("explains quota and busy errors", ...)                         // POST -> 429 envelope code ai_quota -> alert with the API message
it("does not send twice while an answer is pending", ...)         // Review Focus 3: POST never resolves; Enter twice -> one POST
it("labels an answer with the persona it was asked as", ...)      // Review Focus 5: deferred POST; switch persona; resolve -> "as Fan"
it("adds a new line with Shift+Enter and counts near the limit", ...)
it("asks about the running order from its card", ...)             // click "Ask the assistant about this card" -> posted question "Explain the running order at lap 30."
it("opens as a drawer below the docked width and closes with Escape", ...) // Header "Assistant" button aria-expanded; Escape closes
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/Markdown.test.tsx tests/AssistantPanel.test.tsx` fails.
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run the tests to see them pass.** Same command. Then the full frontend checks: `npm run lint; npm run typecheck; npm test; npm run build`.

---

### Task 12: Browser check, saved examples, docs

**Files:**
- Create:
  - `scripts/browser_check.py` (runs inside the Playwright container; no repository dependency);
  - `docs/screenshots/phase8-s1-*.png`.
- Modify:
  - `frontend/README.md`, `backend/README.md`;
  - `docs/verification-notes.md` (new §13);
  - `F1_Telemetry_Intelligence_Master_Prompt_v2.md` (§12: the new endpoints and the AI query fields);
  - `backend/app/main.py` (version 0.8.0), `frontend/package.json` (version 0.8.0).

- [ ] **Step 1: Bring the stack up with the browser origin allowed, and apply migration 0008.**
  `CORS_ORIGINS=http://localhost:5173,http://host.docker.internal:5173 python scripts/dev.py up` (bash; `up` runs the migrations).
  Then `curl -s "localhost:8000/api/sessions/11377/state?lap=30"` should answer with `"lap":30` and RUS first.
- [ ] **Step 2: Save the example answers** (live quota: about 26 Flash-Lite requests).
  `python scripts/dev.py ai-examples --session 11377`
  It should print `saved` for most questions. Then `curl -s "localhost:8000/api/ai/examples?session_key=11377&persona=fan"` should list several non-null `saved` answers. Note any that weren't verified.
- [ ] **Step 3: Start Vite for the container.** In the background, from `C:\dev\F1-BUDDY\frontend`:
  `VITE_API_BASE_URL=http://host.docker.internal:8000 npx vite --host 0.0.0.0 --port 5173 --strictPort`
- [ ] **Step 4: Write `scripts/browser_check.py`.** Use Playwright sync with Chromium. It collects console errors and page errors, then:
  1. `/?persona=fan&theme=dark` at 1280×900: wait for the running-order table; screenshot `phase8-s1-fan-dark.png`; record the strip text.
  2. `/?persona=engineer&theme=light&lap=33&drivers=3` at 1280×900: wait for the speed-trace figure; screenshot `phase8-s1-engineer-light.png`.
  3. `/?persona=fan` at 1280×900: click the first saved example; wait for its answer; screenshot `phase8-s1-assistant.png`.
  4. `/?persona=fan&theme=dark` at 390×844: open the assistant sheet; screenshot `phase8-s1-phone.png`.

  It prints JSON with `console_errors`, `strip_default`, `strip_lap33`, `order_rows` and `saved_answer_shown`.
- [ ] **Step 5: Run the check.**
  `MSYS_NO_PATHCONV=1 docker run --rm --ipc=host -v "C:/dev/F1-BUDDY/docs/screenshots:/out" -v "C:/dev/F1-BUDDY/scripts:/scripts" mcr.microsoft.com/playwright/python:v1.65.2-noble sh -c "pip install -q playwright==1.65.2; python /scripts/browser_check.py"`
  Expected:
  - `console_errors: []`;
  - `strip_default` contains "Lap 51 / 51" and "Chequered flag";
  - `strip_lap33` contains "Safety Car";
  - `order_rows` is 22;
  - `saved_answer_shown` is true.
- [ ] **Step 6: Look at the four screenshots** (Read tool) against the mockups (`.superpowers/brainstorm/…/visual-direction.html`) and the HIG checklist: hierarchy, spacing, contrast in both themes, nothing clipped at 390 px. Fix what's off, then rerun Step 5.
- [ ] **Step 7: Update the docs.**
  - **`frontend/README.md`:** the frame, the personas and themes, and the URL parameters (`session`, `persona`, `lap`, `drivers`, `theme`).
  - **`backend/README.md`:** `/state`, `/ai/examples`, the `persona`/`page`/`at_lap` fields, and `dev.py ai-examples`.
  - **Spec §12:** add `GET /api/sessions/{key}/state` and `GET /api/ai/examples`.
  - **Verification notes §13 "Race state (Phase 8 slice 1)":**
    - the stint split at the lap-36 pit-lane pass (tyre age continues; it isn't a stop);
    - the lap-time fallback to timestamps;
    - the lap-30, lap-33 and lap-51 values;
    - the browser-check result and screenshots.
  - **Versions:** backend `0.8.0`, frontend `0.8.0`.
- [ ] **Step 8: Run the full checks.**
  - `python scripts/dev.py test` (producer and backend pass);
  - `cd C:\dev\F1-BUDDY\frontend; npm run lint; npm run typecheck; npm test; npm run build` (all pass);
  - `graphify update .`.
- [ ] **Step 9: Hand over.** List the changed files and the screenshots for the owner to review and commit. Stop Vite; leave the stack running.
