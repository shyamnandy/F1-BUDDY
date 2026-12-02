# Phase 8 · Slice 2A (Overview data + Fan Overview) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The complete Fan Overview. It covers:
- key takeaways;
- the official result;
- the race story;
- position and gap charts;
- tyre strategy;
- a sector heat map;
- teammate battles;
- highlights.

Linked views connect them: clicking a takeaway or a story moment moves the lap slider and selects drivers. Behind it come four read endpoints: race progress, sectors, story and takeaways.

**Architecture:**
- **Backend (Tasks 1–4):** pure analytics modules computed from timing data the API already loads with `load_context`. There's no telemetry scan, so each endpoint stays light on Render's 0.1 CPU. They reuse slice 1's `race_state` functions.
- **Frontend (Tasks 5–10):** the Overview page splits by persona. The Fan Overview is built from new cards and Recharts charts; the Engineer Overview keeps slice 1's cards until slice 2B. Task 10 assembles the page, runs the browser check and updates the docs.

**Tech Stack:** Python 3.12, FastAPI, psycopg 3, Pydantic v2, pytest · React 19, TypeScript, Tailwind 4, TanStack Query 5, React Router 8, Recharts 3, Vitest + RTL.

**Spec:** `docs/superpowers/specs/2026-11-30-phase8-frontend-design.md` (§5.5, §5.6 Overview Fan column, §5.7, §6, §8, §10).

## Global Constraints

**Process**
- **No commits.** The owner commits everything.
- **Backend tests:** `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths> -v` from the repo root (`BT`).
- **Frontend tests** from an upper-case path: `cd C:\dev\F1-BUDDY\frontend; npx vitest run <file>` (`FT`). Before finishing a task, run `npm run lint; npm run typecheck; npm test; npm run build`.
- **Don't run `graphify update`;** the controller runs it at the end. When exploring, run `graphify query` before grep.

**Product rules**
- **No new dependencies.** No component libraries. `VITE_API_BASE_URL` stays the only build-time variable.
- **Own design:** extend slice 1's tokens and components (`frontend/src/index.css`, `components/ui/*`). The owner reviews the look after the whole UI exists, so no external visual references.
- **Honesty:**
  - the HISTORICAL REPLAY badge stays always visible;
  - every derived value carries provenance ("Derived from lap times"), and official values say "Official";
  - no "fault", "failure" or "damage" wording.
- **API:** the error envelope; 404 for an unknown session; named directions instead of signs (`behind_leader_s`, "finished 0.740 s apart"); bounded queries with no telemetry reads in these endpoints.
- **Charts:**
  - at most 2,000 points;
  - team colours go through `readableOn(hex, CARD_SURFACE[theme], 3)`;
  - a team's second driver is dashed;
  - every chart has an accessible name and a "Show as table" view;
  - tabular numbers.
- **Formats:** lap times m:ss.sss; gaps "+12.625"; positions "P5" or "5th" (fan copy).
- **Contrast:** text ≥ 4.5:1 and marks ≥ 3:1 in both themes. Status and accent colours never as text.

## Review Focus

1. **A session without an official result yet** (a replay in progress, or OpenF1 not published). The story's finish reads "Chequered flag"; takeaways leave out the winner, gainer and teammate lines; the result and teammate cards show an empty state. Tests: Task 3 `test_story_without_results_ends_with_the_chequered_flag`, Task 4 `test_fan_takeaways_without_results_skip_result_lines`, Task 6 `explains a missing classification`.
2. **A race still being replayed** (laps stored only up to lap N). Progress points stop at N, nothing crashes, and the charts draw what exists. Test: Task 1 `test_progress_follows_only_the_laps_stored`.
3. **No drivers selected, or two.** The charts show the top five finishers by default; with a selection, the selected drivers are emphasised and the rest muted. Test: Task 7 `shows the top five when nobody is selected`.
4. **An evidence link to a lap beyond the race, or to drivers not in the session.** Ignored safely: the lap is clamped and unknown drivers dropped. Test: Task 5 `ignores evidence outside the session`.
5. **A retired car in charts and bars.** Its line and tyre bar end at its last completed lap, and the legend says OUT. Tests: Task 7 `ends a retired car's line at its last lap`, Task 8 `ends a retired car's bar at its last lap`.

---

### Task 1: Race progress (positions, gaps, stints per lap)

**Files:**
- Create: `backend/app/analytics/race_progress.py`
- Modify:
  - `backend/app/services/race_state_service.py` (add `race_progress(conn, session_key)`);
  - `backend/app/schemas/api.py`;
  - `backend/app/controllers/sessions.py` (`GET /api/sessions/{key}/race-progress`).
- Test:
  - `backend/tests/unit/test_race_progress.py`;
  - `backend/tests/integration/test_api_overview.py` (new file, shared by Tasks 1–4).

**Interfaces:**
- **Consumes:**
  - from `app/analytics/race_state.py`: `lap_times`, `unfinished_laps`, `running_order`, `real_stops`;
  - `load_context`;
  - `reads.session_results` (status by driver).
- **Produces:**
  - `progress_points(times, stints, statuses, unfinished, total_laps) -> dict[int, list[dict]]`: per driver, one point per lap N in 1..total_laps while the car isn't retired at N. Each point is `{lap, position, behind_leader_s, laps_behind}`, taken from `running_order(times, stints, N, statuses, unfinished)`.
  - `stint_bars(stints) -> dict[int, list[dict]]`: per driver, `{compound, lap_start, lap_end, tyre_age_at_start}` (age of the set when fitted; 0 = new). A continuation stint (see `real_stops`) merges into the previous bar, so RUS has 2 bars, not 3.
  - Models: `ProgressPoint {lap, position, behind_leader_s, laps_behind}`; `StintBar {compound, lap_start, lap_end, tyre_age_at_start}`; `ProgressDriver {driver_number, acronym, team_name, team_colour, final_position (official, or null), status (Finished|DNF|DNS|DSQ|null), last_lap, points: list[ProgressPoint], stints: list[StintBar]}`; `RaceProgress {session_key, total_laps, drivers: list[ProgressDriver], provenance: dict[str, str]}`.
  - Drivers are ordered by official position (unclassified last, most laps first), or by the last lap's derived order when there's no result.
  - `provenance = {"positions": "Derived from summed lap times; penalties appear in the final classification.", "stints": "OpenF1 stints; a pit-lane pass without new tyres is merged."}`

- [ ] **Step 1: Write the failing tests** (unit tests with small inputs, as in `test_race_state.py`; integration tests on `recorded_race_db`).

```python
# unit
def test_points_stop_when_a_car_retires():
    pts = progress_points({1: [100.0] * 3, 2: [101.0]}, [], {2: "DNF"}, set(), 3)
    assert [p["lap"] for p in pts[1]] == [1, 2, 3] and [p["lap"] for p in pts[2]] == [1]

def test_a_pit_lane_pass_merges_into_one_bar():
    bars = stint_bars([st(63, 1, "MEDIUM", 1, 31, 2), st(63, 2, "SOFT", 32, 36, 0), st(63, 3, "SOFT", 37, 51, 5)])
    assert bars[63] == [{"compound": "MEDIUM", "lap_start": 1, "lap_end": 31, "tyre_age_at_start": 2},
                        {"compound": "SOFT", "lap_start": 32, "lap_end": 51, "tyre_age_at_start": 0}]

def test_progress_follows_only_the_laps_stored():  # Review Focus 2
    pts = progress_points({1: [100.0] * 2, 2: [101.0] * 2}, [], {}, set(), 2)
    assert [p["lap"] for p in pts[2]] == [1, 2]

# integration
def test_race_progress_gives_every_cars_lap_by_lap_position(client):
    r = client.get("/api/sessions/11377/race-progress").json()
    by = {d["acronym"]: d for d in r["drivers"]}
    assert r["total_laps"] == 51 and len(r["drivers"]) == 22 and r["drivers"][0]["acronym"] == "RUS"
    assert [(p["lap"], p["position"]) for p in by["ANT"]["points"][:1]] == [(1, 17)]
    assert next(p for p in by["PIA"]["points"] if p["lap"] == 30) == {"lap": 30, "position": 2, "behind_leader_s": 11.548,
                                                                     "laps_behind": 0}
    assert (len(by["RUS"]["points"]), len(by["STR"]["points"]), by["STR"]["last_lap"], by["STR"]["status"]) == (51, 7, 7, "DNF")
    assert [b["compound"] for b in by["RUS"]["stints"]] == ["MEDIUM", "SOFT"]
    assert by["BOT"]["final_position"] == 16 and by["COL"]["final_position"] is None

def test_race_progress_for_an_unknown_session_is_not_found(client):
    assert client.get("/api/sessions/424242/race-progress").status_code == 404
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_race_progress.py tests/integration/test_api_overview.py` fails: the module and route are missing.
- [ ] **Step 3: Implement** the files above. `total_laps` is the most laps any car completed; `last_lap` is the car's completed laps.
- [ ] **Step 4: Run the tests to see them pass.** Same command.

---

### Task 2: Sector summary (best and median sectors, top speed)

**Files:**
- Create: `backend/app/analytics/sectors.py`
- Modify:
  - `backend/app/services/race_state_service.py` (or a new `overview_service.py` if you prefer to keep that file focused; say which);
  - `backend/app/schemas/api.py`;
  - `backend/app/controllers/sessions.py` (`GET /api/sessions/{key}/sectors`).
- Test: `backend/tests/unit/test_sectors.py`, `backend/tests/integration/test_api_overview.py`

**Interfaces:**
- **Produces:**
  - `racing_laps(laps, pit_in: set[tuple[int, int]], period_laps: list[tuple[int, int]]) -> list[dict]`: laps where
    - lap > 1,
    - `is_pit_out_lap` isn't true,
    - `(driver, lap)` isn't an in-lap from `pit_stops`,
    - the lap number isn't inside any period's `[start_lap, end_lap]`.

    (It uses timing only. Telemetry-based clean laps belong to slice 3.)
  - `sector_summary(laps) -> dict`: for each driver, `laps_used`, `best: [s1, s2, s3]`, `median: [s1, s2, s3]` (median rounded to 0.001; None when there are no values), and `top_speed_kmh` (max `st_speed` over **all** laps). Also `field_best: [{sector, time_s, driver_number}]` for sectors 1–3.
  - Models: `SectorDriver {driver_number, acronym, team_colour, laps_used, best: list[float|None], median: list[float|None], top_speed_kmh: int|None}`; `SectorBest {sector, time_s, driver_number, acronym}`; `Sectors {session_key, field_best: list[SectorBest], drivers: list[SectorDriver], provenance}`. Drivers in official order (as in Task 1).
  - `provenance = {"sectors": "Official sector times; lap 1, pit in/out laps and Safety Car, VSC and red-flag laps are left out.", "top_speed": "Highest speed-trap reading (official)."}`

- [ ] **Step 1: Write the failing tests.**

```python
# unit
def test_racing_laps_leave_out_lap_one_pit_laps_and_neutralised_laps():
    laps = [lap(1, n, out=(n == 4)) for n in range(1, 8)]
    kept = racing_laps(laps, pit_in={(1, 3)}, period_laps=[(5, 6)])
    assert [l["lap_number"] for l in kept] == [2, 7]

# integration
def test_sectors_give_field_bests_and_each_drivers_best_and_median(client):
    r = client.get("/api/sessions/11377/sectors").json()
    assert [(b["sector"], b["time_s"], b["acronym"]) for b in r["field_best"]] == [
        (1, 37.056, "RUS"), (2, 42.615, "RUS"), (3, 24.346, "LAW")]
    rus = next(d for d in r["drivers"] if d["acronym"] == "RUS")
    assert (rus["laps_used"], rus["best"], rus["median"]) == (42, [37.056, 42.615, 25.159], [38.174, 43.782, 25.379])
    assert next(d for d in r["drivers"] if d["acronym"] == "STR")["laps_used"] == 7
    assert max(d["top_speed_kmh"] for d in r["drivers"]) == 349
    assert "Safety Car" in r["provenance"]["sectors"]
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_sectors.py tests/integration/test_api_overview.py`
- [ ] **Step 3: Implement** the files above. Period laps come from `derive_race_periods(ctx.race_control, year)`.
- [ ] **Step 4: Run the tests to see them pass.**

---

### Task 3: Race story (moments in lap order)

**Files:**
- Create: `backend/app/analytics/race_story.py`
- Modify: the service module from Task 2, `backend/app/schemas/api.py`, `backend/app/controllers/sessions.py` (`GET /api/sessions/{key}/story`)
- Test: `backend/tests/unit/test_race_story.py`, `backend/tests/integration/test_api_overview.py`

**Interfaces:**
- **Consumes:**
  - `race_state` (`lap_times`, `running_order`, `unfinished_laps`, `fastest_lap`);
  - `derive_race_periods`;
  - `app/analytics/race_control.py` (`message_kind`, `cars_in`);
  - the results rows.
- **Produces:** `race_story(*, times, laps, periods, messages, results, drivers, total_laps) -> list[dict]`. Each moment is `{lap, kind, title, detail, drivers: list[int], provenance}`.
  - **Kinds and copy:**

  | kind | lap | title | detail | provenance |
  |---|---|---|---|---|
  | `start` | 1 | "Race start" | "{ACR} leads after lap 1" | derived |
  | `safety_car` / `vsc` / `red_flag` | start_lap | "Safety Car" / "Virtual Safety Car" / "Red flag" | "Laps {a}–{b}" (or "From lap {a}") | official |
  | `retirement` | completed laps + 1 | "{ACR} retires" | "After {n} laps" | official when the result says DNF/DNS/DSQ, else derived (from `unfinished_laps`) |
  | `penalty` | the message's lap | "Penalty for {ACR}" | the race-control message text | official |
  | `fastest_lap` | its lap | "Fastest lap: {ACR}" | "{m:ss.sss}" | derived |
  | `finish` | total_laps | "{ACR} wins" | "By {gap} s from {ACR2}" (from the official gap) | official |
  | `finish`, no result | total_laps | "Chequered flag" | "Official classification not published yet" | official |

  - **Order:** by lap, then kind in the order start, safety_car, vsc, red_flag, retirement, penalty, fastest_lap, finish, then driver number.
  - **Model:** `StoryMoment {lap, kind, title, detail, drivers, provenance}`; `RaceStory {session_key, moments}`.

- [ ] **Step 1: Write the failing tests.**

```python
def test_the_story_of_the_azerbaijan_race_in_lap_order(client):
    m = client.get("/api/sessions/11377/story").json()["moments"]
    assert [(x["lap"], x["kind"]) for x in m] == [
        (1, "start"), (8, "retirement"), (21, "retirement"), (30, "retirement"), (31, "safety_car"),
        (36, "safety_car"), (36, "retirement"), (36, "retirement"), (37, "retirement"), (49, "fastest_lap"),
        (50, "retirement"), (51, "penalty"), (51, "finish")]
    assert m[0]["detail"] == "RUS leads after lap 1" and m[4]["detail"] == "Laps 31–35"
    assert (m[-1]["title"], m[-1]["detail"]) == ("RUS wins", "By 0.196 s from VER")
    assert m[9]["detail"] == "1:44.916" and m[-2]["title"] == "Penalty for COL"
    assert [x["title"] for x in m if x["lap"] == 36 and x["kind"] == "retirement"] == ["NOR retires", "GAS retires"]  # by car number: 1, 10

def test_story_without_results_ends_with_the_chequered_flag():  # Review Focus 1 (unit, small inputs, results=[])
    ...  # finish moment title "Chequered flag"; retirements come from unfinished laps with provenance "derived"
```

  (Write the second test with a 3-lap, 2-car input in the style of `test_race_state.py`. Car 2 has a timeless lap 2, so it retires on lap 2.)
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_race_story.py tests/integration/test_api_overview.py`
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run the tests to see them pass.**

---

### Task 4: Key takeaways (deterministic sentences with evidence)

**Files:**
- Create: `backend/app/analytics/takeaways.py`
- Modify:
  - the service module;
  - `backend/app/schemas/api.py`;
  - `backend/app/controllers/sessions.py` (`GET /api/sessions/{key}/takeaways?persona=fan|engineer`, default fan, 422 otherwise).
- Test: `backend/tests/unit/test_takeaways.py`, `backend/tests/integration/test_api_overview.py`

**Interfaces:**
- **Produces:**
  - `display_name(full_name: str | None, acronym: str | None) -> str`: "George RUSSELL" becomes "George Russell"; with no full name, the acronym.
  - `takeaways(persona, *, results, lap1_order, periods, story, fastest, tyre_at_fastest, strongest_anomaly) -> list[dict]`. Each item is `{id, text, evidence: {kind: "result"|"lap"|"driver"|"anomaly", lap: int|None, drivers: list[int], anomaly_id: str|None}, provenance: "official"|"derived"}`.
  - Model `Takeaway`; `Takeaways {session_key, persona, items}`.
- **Fan templates**, in order; a line is skipped when its data is missing:

| id | text (11377 value) | evidence | provenance |
|---|---|---|---|
| `winner` | "George Russell won by 0.196 s from Max Verstappen." | result, lap 51, [63, 3] | official |
| `biggest_gain` | "Andrea Kimi Antonelli gained 12 places after lap 1 to finish 5th." (use the roster's full name) | driver, lap 1, [12] | derived |
| `safety_cars` | "Two Safety Car periods, laps 31–35 and 36–38, bunched the field." (one: "A Safety Car period, laps …"; VSC/red flag named likewise) | lap, lap 31 | official |
| `closest_teammates` | "Haas teammates Esteban Ocon and Oliver Bearman finished 0.740 s apart." (classified pairs only; smallest gap) | driver, lap 51, [31, 87] | official |
| `fastest_lap` | "George Russell set the fastest lap, 1:44.916 on lap 49." | lap, lap 49, [63] | derived |
| `retirements` | "Seven cars retired; the first stopped on lap 8." (count spelled out for 0–10) | lap, lap 8 | official |

- **Engineer templates** (used by slice 2B):

| id | text (11377 value) | evidence |
|---|---|---|
| `margin` | "Official margin 0.196 s; on summed lap times it was 0.316 s (timing gaps and penalties differ)." | result, lap 51, [63, 3] |
| `fastest_lap` | "Fastest lap 1:44.916, RUS on lap 49, on 18-lap-old softs." | lap, lap 49, [63] |
| `biggest_loss` | "PIA lost 11 places after lap 1 (2nd to 13th)." | driver, lap 1, [81] |
| `strongest_anomaly` | "Strongest anomaly: {explanation}" (from the latest completed detection run, ordered by severity then \|robust z\|), or "Anomaly detection hasn't run for this session." | anomaly (with id) or none |

- [ ] **Step 1: Write the failing tests.**

```python
def test_fan_takeaways_tell_the_race_in_plain_sentences(client):
    items = client.get("/api/sessions/11377/takeaways").json()["items"]
    assert [i["id"] for i in items] == ["winner", "biggest_gain", "safety_cars", "closest_teammates", "fastest_lap",
                                        "retirements"]
    assert items[0]["text"] == "George Russell won by 0.196 s from Max Verstappen."
    assert items[3]["text"] == "Haas teammates Esteban Ocon and Oliver Bearman finished 0.740 s apart."
    assert items[2]["evidence"] == {"kind": "lap", "lap": 31, "drivers": [], "anomaly_id": None}

def test_engineer_takeaways_name_the_numbers(client):
    items = client.get("/api/sessions/11377/takeaways", params={"persona": "engineer"}).json()["items"]
    assert items[0]["text"].startswith("Official margin 0.196 s; on summed lap times it was 0.316 s")
    assert items[1]["text"] == "Fastest lap 1:44.916, RUS on lap 49, on 18-lap-old softs."
    assert items[2]["text"] == "PIA lost 11 places after lap 1 (2nd to 13th)."
    assert items[3]["text"] == "Anomaly detection hasn't run for this session." and items[3]["evidence"]["anomaly_id"] is None

def test_fan_takeaways_without_results_skip_result_lines():  # Review Focus 1 (unit)
    ...  # results=[] → no winner, biggest_gain or closest_teammates items; safety_cars and fastest_lap remain

def test_a_bad_persona_is_refused(client):
    assert client.get("/api/sessions/11377/takeaways", params={"persona": "boss"}).status_code == 422
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_takeaways.py tests/integration/test_api_overview.py`
- [ ] **Step 3: Implement** the files above.
  - Pull the lap-1 order from `running_order(..., 1, ...)`.
  - The tyre at the fastest lap comes from `tyre_on_lap`.
  - The strongest anomaly comes from `repositories/anomalies.runs` + `list_anomalies(order="severity", limit=1)`.
- [ ] **Step 4: Run the tests to see them pass.** Then run the backend unit folder plus `tests/integration/test_api_state.py`.

---

### Task 5: Frontend data, persona split and linked selection

**Files:**
- Modify: `frontend/src/api/types.ts`, `frontend/src/hooks/queries.ts`, `frontend/src/pages/Overview.tsx`
- Create:
  - `frontend/src/pages/FanOverview.tsx` and `frontend/src/pages/EngineerOverview.tsx` (the engineer page = today's slice-1 cards, moved);
  - `frontend/src/state/evidence.ts`.
- Test: `frontend/tests/evidence.test.tsx`, `frontend/tests/Overview.test.tsx` (keep green; add the persona split), `frontend/tests/api-fixtures.ts`

**Interfaces:**
- **Types:** `RaceProgress`, `ProgressDriver`, `ProgressPoint`, `StintBar`, `Sectors`, `SectorDriver`, `SectorBest`, `RaceStory`, `StoryMoment`, `Takeaways`, `Takeaway`, `Evidence`, mirroring Tasks 1–4.
- **Hooks:** `useRaceProgress(key?)`, `useSectors(key?)`, `useStory(key?)`, `useTakeaways(key?, persona)`, `useResults(key?)`. Each has `staleTime: Infinity`, because historical data doesn't change.
- **`useEvidence(): (e: Evidence) => void`:**
  - sets the URL lap to `clamp(e.lap, 1, totalLaps)` when given;
  - replaces the driver selection with the first two of `e.drivers` that are in the session's roster, when given;
  - for an anomaly, routes to `/anomalies/:id`; that route arrives in slice 4, so until then it only sets the lap and drivers.
- **`Overview`** renders `FanOverview` or `EngineerOverview` by persona.
- **Fixtures:** trimmed real responses from the local API for the four endpoints, plus `/results`.

- [ ] **Step 1: Write the failing tests.**
  - `applies a takeaway's lap and drivers to the link`: evidence `{kind: "driver", lap: 1, drivers: [12]}` gives `?lap=1&drivers=12`.
  - `ignores evidence outside the session` (Review Focus 4): lap 99 clamps to 51; an unknown driver 7 is dropped.
  - `shows the fan overview by default and the engineer overview when switched`.
- [ ] **Step 2: Run them to see them fail.** Then implement, then run `FT tests/evidence.test.tsx tests/Overview.test.tsx` and the full frontend checks.

---

### Task 6: Takeaways card and Result card

**Files:**
- Create: `frontend/src/components/overview/TakeawaysCard.tsx`, `frontend/src/components/overview/ResultCard.tsx`
- Test: `frontend/tests/TakeawaysCard.test.tsx`, `frontend/tests/ResultCard.test.tsx`

**Interfaces:**
- **`TakeawaysCard({ persona })`:**
  - title "Key takeaways";
  - each item is a button; clicking it calls `useEvidence()(item.evidence)`;
  - a provenance badge per item ("Official" / "Derived from lap times");
  - loading, empty and error states.
- **`ResultCard()`:**
  - title "Result", with an "Official" badge;
  - a podium row for P1–P3: team-colour bar, acronym, full name, gap chip ("Winner", "+0.196", "+10.704");
  - a "Full classification" toggle that expands the 22-row table (position or "—", acronym, team, laps, status, gap or status text, points);
  - empty state "The official classification isn't published yet." when `/results` is `[]`.

- [ ] **Step 1: Write the failing tests.**
  - `lists the fan takeaways and moves the race to a takeaway's lap` (click "Two Safety Car…" → URL `lap=31`).
  - `labels each takeaway's source`.
  - `shows the podium with gaps`.
  - `expands the full classification with retirements` (BOT "DNF", P16).
  - `explains a missing classification` (Review Focus 1).
- [ ] **Step 2: Run them to see them fail.** Then implement, then run them to see them pass, then the full checks.

---

### Task 7: Position chart and Gap chart

**Files:**
- Create: `frontend/src/components/overview/PositionChart.tsx`, `frontend/src/components/overview/GapChart.tsx`, `frontend/src/components/ui/ChartTable.tsx` (the shared "Show as table" toggle)
- Test: `frontend/tests/ProgressCharts.test.tsx`

**Interfaces:**
- **`PositionChart()`** (data: `useRaceProgress`):
  - x = lap 1..total; y = position, reversed so P1 is at the top, ticks 1, 5, 10, 15, 20;
  - one line per driver;
  - emphasised drivers: the URL selection, or by default the top five official finishers. They get team colours via `readableOn` at 2.5 px, with the second team driver dashed;
  - every other driver: a 1 px muted line;
  - a reference line at the dashboard's current lap;
  - accessible name "Positions lap by lap";
  - a legend of the emphasised drivers, with "OUT" for retired ones.
- **`GapChart()`:** the emphasised drivers' `behind_leader_s` per lap, with points where `laps_behind > 0` left out; y axis "s behind the leader"; accessible name "Gap to the leader".
- **`ChartTable({ caption, columns, rows })`:** a `<details>` "Show as table" containing a `<table>`.

- [ ] **Step 1: Write the failing tests.**
  - `shows the top five when nobody is selected` (Review Focus 3): the legend lists RUS, VER, HAD, LEC, ANT.
  - `emphasises the selected drivers`: `?drivers=81,12` gives a legend of PIA and ANT.
  - `ends a retired car's line at its last lap` (Review Focus 5): the table row for STR has 7 laps; the legend says OUT.
  - `offers each chart as a table`.
- [ ] **Step 2: Run them to see them fail.** Then implement (Recharts `LineChart`, `isAnimationActive={false}`), then run them to see them pass, then the full checks.

---

### Task 8: Tyre strategy and Sector heat map

**Files:**
- Create: `frontend/src/components/overview/TyreStrategyCard.tsx`, `frontend/src/components/overview/SectorHeatMap.tsx`
- Test: `frontend/tests/TyreStrategy.test.tsx`, `frontend/tests/SectorHeatMap.test.tsx`

**Interfaces:**
- **`TyreStrategyCard()`:**
  - one row per driver, in official order;
  - a horizontal track from lap 1 to total, with one segment per `StintBar` in its tyre colour, the compound letter inside (dark text), and a muted ring as `TyreIcon` has;
  - a marker at the current lap;
  - each row's `aria-label` reads like "RUS: Medium laps 1–31, Soft laps 32–51";
  - a retired car's track ends at `last_lap`, with "OUT".
- **`SectorHeatMap()`:**
  - a `<table>` with columns Driver, S1, S2, S3 (best) and Top speed;
  - each cell shaded by the gap to the field best on a sequential scale (dataviz skill; at least 3:1 between the lightest and darkest shade);
  - the field best per sector is marked with text, "Fastest" in sr-only plus a visible ● marker (never colour alone);
  - a median row toggle;
  - a provenance badge.

- [ ] **Step 1: Write the failing tests.**
  - `draws each car's stints in order`: the RUS label is "RUS: Medium laps 1–31, Soft laps 32–51".
  - `ends a retired car's bar at its last lap` (Review Focus 5): STR "… laps 1–7 · OUT".
  - `marks the fastest sector times`: S1 37.056 RUS and S3 24.346 LAW are marked "Fastest".
  - `shows top speeds`: LAW 349 km/h.
- [ ] **Step 2: Run them to see them fail.** Then implement, then run them to see them pass, then the full checks.

---

### Task 9: Race story, Teammate battles, Highlights

**Files:**
- Create: `frontend/src/components/overview/RaceStoryCard.tsx`, `frontend/src/components/overview/TeammateBattlesCard.tsx`, `frontend/src/components/overview/HighlightsCard.tsx`
- Test: `frontend/tests/RaceStory.test.tsx`, `frontend/tests/FanCards.test.tsx`

**Interfaces:**
- **`RaceStoryCard()`:**
  - a vertical timeline of moments, each with an icon by kind, a "Lap N" chip, the title and the detail;
  - each moment is a button that applies evidence `{kind: "lap", lap, drivers}`;
  - the moment at or before the current lap is highlighted (`aria-current="step"`).
- **`TeammateBattlesCard()`** (from `/results`):
  - one row per team: both acronyms with their positions or "OUT", the winner of the pair in bold, and a chip "0.740 s apart" (classified pairs) or "Both retired" / "{ACR} retired";
  - sorted by the closest classified gap first;
  - clicking a row selects both drivers.
- **`HighlightsCard()`:** three tiles:
  - "Fastest lap": 1:44.916, RUS · lap 49 (from the story's `fastest_lap`);
  - "Top speed": 349 km/h, LAW (from `/sectors`);
  - "Biggest gain": +12 places, ANT (from the fan takeaways' `biggest_gain` evidence and text).
  - A tile is hidden when its data is missing.

- [ ] **Step 1: Write the failing tests.**
  - `lists the story and jumps to a moment's lap` (click "STR retires" → `lap=8&drivers=18`).
  - `marks the moment at the current lap`.
  - `pairs teammates closest first` (the first row is OCO/BEA "0.740 s apart").
  - `shows the three highlights`.
- [ ] **Step 2: Run them to see them fail.** Then implement, then run them to see them pass, then the full checks.

---

### Task 10: Fan Overview layout, browser check, docs

**Files:**
- Modify:
  - `frontend/src/pages/FanOverview.tsx`;
  - `scripts/browser_check.py` (add fan-overview checks);
  - `frontend/README.md`, `backend/README.md` (the four endpoints);
  - `F1_Telemetry_Intelligence_Master_Prompt_v2.md` §12 (the endpoint list only);
  - `docs/verification-notes.md` (a short §14 with the slice 2A values).
- Test: `frontend/tests/FanOverview.test.tsx`

**Interfaces:**
- **Layout at ≥1280 px** (two content columns beside the docked assistant):
  - row 1: TakeawaysCard | ResultCard;
  - row 2: RaceStoryCard | RunningOrderCard (slice 1);
  - row 3: PositionChart, full width;
  - row 4: GapChart | HighlightsCard;
  - row 5: TyreStrategyCard, full width;
  - row 6: TeammateBattlesCard | SectorHeatMap.
- **Below 1280 px,** one column in the same order. Cards keep slice 1's `Card` component.
- **Browser check:** on `/?persona=fan` at 1280×900, record:
  - `takeaways_count` (6);
  - `story_moments` (13);
  - `tyre_rows` (22);
  - clicking the "Two Safety Car…" takeaway sets the strip to "Lap 31 / 51";
  - full-page screenshot `phase8-s2a-fan.png`.

  Keep every existing expectation.

- [ ] **Step 1: Write the failing test** `renders every fan card in order`: the card headings, in DOM order, are Key takeaways, Result, Race story, Running order, Positions…, Gap…, Highlights, Tyre strategy, Teammate battles, Sector times.
- [ ] **Step 2: Run it to see it fail.** Then implement, then run it to see it pass, then the full frontend checks.
- [ ] **Step 3: Browser check against the local stack.** Use the slice-1 procedure: Vite with `VITE_API_BASE_URL=http://host.docker.internal:8000` and `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=host.docker.internal`, and the Playwright container. Expect all expectations met and no console errors. Look at the screenshot and fix only clear defects.
- [ ] **Step 4: Docs** as listed. Then list the changed files for the owner.
