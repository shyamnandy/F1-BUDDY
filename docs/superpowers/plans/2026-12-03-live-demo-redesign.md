# Live Demo Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task
> (one Part per chat session). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn F1 Buddy into a live-telemetry demo: new frame (sidebar, top bar, stream strip, race clock, full-height
assistant, bento grid), a Live mode where the dashboard and the assistant know only the laps streamed so far, and a
rebuilt Compare page.

**Architecture:** Frontend frame becomes three full-height columns (`Sidebar | main | AssistantPanel`) with a 12-column
card grid. Live mode is a `view` URL parameter; its cutoff lap is the dashboard's lap. The backend enforces the cutoff:
one `cut_session()` helper trims a `SessionContext` to lap N, reused by the AI context, the tools and the aggregate
endpoints (`up_to_lap`). Compare is rebuilt from existing results, pace and progress data.

**Tech Stack:** React 19 + Vite + Tailwind v4 + React Query + Vitest (frontend); FastAPI + psycopg + pytest (backend).

**Spec:** `docs/superpowers/specs/2026-12-03-live-demo-redesign-design.md` (read it first; section numbers below
refer to it).

## How this plan is run

Four Parts, one chat each, in order: **A** Frame → **B** Live mode backend → **C** Live mode frontend → **D** Compare.
Each Part ends deployable. The user commits: **never run `git commit` or `git push`**. Where a step says "Commit",
stop instead, and at the end of the Part give the user the exact `git add` / `git commit` / `git push` commands to run.
At the end of each Part also update `docs/superpowers/handoff.md` (what was done, what's next) and run
`graphify update .` from the repo root.

## Global Constraints

- Never commit or push; the user does all git operations.
- $0 hosting: no new paid services, no new runtime dependencies unless a task names one (none do).
- Copy: brand name "F1 Buddy"; status chip wording exactly `Live replay · Baku 2026 · Lap N/T`, `Replay paused`,
  `Historical replay`, `Race finished`; locked-card text "Revealed at the chequered flag"; live answers start
  "As of lap N of T".
- Race clock format `MM:SS`, minutes zero-padded to 2 digits and allowed past 99, seconds `00`–`59`.
- URL parameter for the mode is `view` (`live` default, `full`); never reuse `mode` (Compare uses it).
- Colour never carries meaning alone (status dots + words); keep the contrast rules documented in
  `frontend/src/index.css`; both themes work.
- Links keep their query string (persona, lap, drivers, view).
- Do not copy the reference images' look; the logo must not resemble the F1 logo or a team's.
- Never press real Ask buttons in automated browser checks.
- Commands — frontend: `cd C:\dev\F1-BUDDY\frontend; npm run lint; npm run typecheck; npm test; npm run build`
  (upper-case path). Backend: `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths>`
  (Docker Desktop must be running; full run `python scripts/dev.py test`).

## Review Focus

1. **A cached answer leaks the future:** the same question asked in Full race and then in Live mode must not return
   the Full-race answer. Test in Task B4 (cache key differs by cutoff).
2. **A new replay resets the counters** (`processed_total` drops): the stream strip shows `—` for the rate, never a
   negative or huge number. Test in Task A3.
3. **The link's lap is later than the streamed lap** (shared link `?lap=40` while the stream is at lap 9): the cutoff
   is the lap the dashboard shows, and the assistant never gets a lap the user isn't seeing. Test in Task C1.
4. **No race time yet** (`race_time_s` null before the start, or no run): the clock shows `00:00`, never `NaN:NaN`.
   Test in Task A4.
5. **Compare with a retired driver or the same driver twice:** retired → "Retired on lap N" and `—` for finish
   metrics; same driver twice → button disabled with "Pick two different drivers". Test in Task D2/D3.

---

## Part A — Frame (spec §7.1–§7.3, §7.5)

### Task A1: Nav metadata, logo and sidebar

**Files:**
- Modify: `frontend/src/components/layout/nav.ts`
- Create: `frontend/src/components/layout/Logo.tsx`, `frontend/src/components/layout/Sidebar.tsx`,
  `frontend/src/components/layout/icons.tsx`
- Modify: `frontend/index.html` (favicon → inline SVG data URL of the logo mark)
- Test: `frontend/tests/Sidebar.test.tsx`

**Interfaces:**
- Produces: `NavItem { to; label; end?; title: string; subtitle: string; icon: IconName; bottom?: boolean }`;
  `NAV` (Admin has `bottom: true`); `type IconName = "overview" | "driver" | "compare" | "anomalies" | "replay" |
  "assistant" | "admin" | "menu"`; `NavIcon({ name, className })`; `LogoMark({ className })`;
  `Sidebar({ open, onClose }: { open: boolean; onClose(): void })`; `pageMeta(pathname: string): NavItem`
  (longest-prefix match, `/anomalies/:id` → Anomalies).

- [ ] **Step 1: Write the failing tests** in `Sidebar.test.tsx` using `renderApp("/?session=11377&lap=9&drivers=3,63")`
  (see `tests/helpers.tsx`): the "Pages" navigation contains links Overview, Driver, Compare, Anomalies, Replay,
  Assistant, Admin; each `href` keeps `?session=11377&lap=9&drivers=3,63`; the current page's link has
  `aria-current="page"`; the text "F1 Buddy" is present; `pageMeta("/anomalies/abc").label === "Anomalies"`.
- [ ] **Step 2: Run** `npm test -- Sidebar` → FAIL (no Sidebar).
- [ ] **Step 3: Implement.** Icons: 24×24 stroke SVGs, `aria-hidden`, same `ICON` props pattern as `Header.tsx`.
  Logo: rounded tile in `var(--accent-fill)` holding a white speed-trace polyline (dips into a corner, climbs out)
  ending in a dot; wordmark "F1 Buddy" beside it. Sidebar per spec §7.1: `xl` 232 px with labels; `lg` 72 px rail with
  `aria-label` per link and `title` tooltip; below `lg` a drawer (`role="dialog"`, `aria-modal`, Escape and backdrop
  close, focus moves into it on open and back to the menu button on close). Active link `bg-accent-fill text-white`.
  Titles/subtitles: Overview "Race overview" / "The race at the current lap"; Driver "Driver" / "One car's race";
  Compare "Compare" / "Two drivers, head to head"; Anomalies "Anomalies" / "What the detector flagged"; Replay
  "Replay" / "Telemetry as it streamed"; Assistant "Assistant" / "Ask about the race"; Admin "Admin" / "Replay control".
- [ ] **Step 4: Run** `npm test -- Sidebar` → PASS.

### Task A2: AppShell three columns, top bar, status chip, bento `Cell`

**Files:**
- Modify: `frontend/src/components/layout/AppShell.tsx`, `frontend/src/components/layout/Header.tsx`,
  `frontend/src/components/ui/Cell.tsx`, `frontend/src/components/race/RaceStrip.tsx` (remove `HistoricalReplayBadge`)
- Create: `frontend/src/components/layout/StatusChip.tsx`
- Delete: `frontend/src/components/race/DriverSelect.tsx` if nothing else imports it (move `selectClass` to
  `components/ui/styles.ts` if still used)
- Modify tests: `frontend/tests/Shell.test.tsx`, `frontend/tests/RaceStrip.test.tsx`, `frontend/tests/ui.test.tsx`
- Test: `frontend/tests/StatusChip.test.tsx`

**Interfaces:**
- Consumes: `Sidebar`, `pageMeta`, `NavIcon` (A1).
- Produces: `chipText(status: ReplayStatus | undefined, state: RaceState | undefined): { label: string; live: boolean }`;
  `Cell({ span?: "s" | "m" | "l" | "full"; wide?: boolean; fit?: boolean; children })` — `wide` is an alias of
  `span="full"`, default span `"m"`; classes `lg:col-span-4 | 6 | 8 | 12`; main grid `lg:grid-cols-12`.
  `Header({ onMenu }: { onMenu(): void })` renders the top bar.

- [ ] **Step 1: Write failing tests.** `StatusChip.test.tsx`: run `RUNNING` at lap 9 of 51 →
  `{ label: "Live replay · Baku 2026 · Lap 9/51", live: true }`; `PAUSED` → `"Replay paused"`; no run →
  `"Historical replay"`; `COMPLETED` or state lap === total → `"Race finished"`. Place name from the session
  (`location` + `year`), not hard-coded. `Shell.test.tsx`: no element labelled "Session" and no "Add driver" control;
  a `heading` with the page title ("Race overview" on `/`); the assistant panel is present beside main at the default
  test viewport. `ui.test.tsx`: `<Cell span="s">` has `lg:col-span-4`, `<Cell wide>` has `lg:col-span-12`.
- [ ] **Step 2: Run** `npm test -- StatusChip Shell ui RaceStrip` → FAIL.
- [ ] **Step 3: Implement.** AppShell from `xl`: `grid xl:grid-cols-[232px_minmax(0,1fr)_400px]`, `lg`:
  `grid-cols-[72px_minmax(0,1fr)]`; sidebar and assistant `sticky top-0 h-screen`; the middle column holds Header,
  WakingBanner, StreamStrip slot (A3), RaceStrip, LapSlider, error, then `main` (`grid gap-4 lg:grid-cols-12`). Keep
  `inert={modal}` on everything except the assistant. Header: left `h1` page title + subtitle + `StatusChip`; right
  persona `SegmentedControl`, theme button, the below-`xl` Assistant button (unchanged ids/aria), and below `lg` a menu
  button (`NavIcon name="menu"`, `aria-label="Open menu"`) calling `onMenu`. Session `<select>` and `DriverSelect`
  removed; `useDashboard` already defaults to the first session.
- [ ] **Step 4: Run** the same tests → PASS; then the full `npm test` and fix any test that relied on the old header
  (update assertions, don't delete coverage).

### Task A3: Stream strip

**Files:**
- Create: `frontend/src/utils/streamRates.ts`, `frontend/src/components/stream/StreamStrip.tsx`
- Modify: `frontend/src/components/layout/AppShell.tsx` (render it except on `/admin` and `/assistant`)
- Test: `frontend/tests/streamRates.test.ts`, `frontend/tests/StreamStrip.test.tsx`

**Interfaces:**
- Produces: `interface RateSample { atMs: number; processed: number }`;
  `pushSample(samples: RateSample[], processed: number | null, atMs: number, max = 12): RateSample[]` (a lower value
  than the last sample clears the history and starts again from the new value);
  `ratePerSecond(samples: RateSample[]): number | null` (last two samples; null if fewer than two or Δt ≤ 0);
  `StreamStrip()` (reads `useReplayStatus`, `useDashboard`, latest anomaly run via `useAnomalies` with `limit: 1`).

- [ ] **Step 1: Write failing tests.** `streamRates.test.ts`: samples 1000 @0 ms and 1600 @5000 ms → `120`; a third
  sample of 200 (counter reset) → history is `[200]` and rate `null`; 13 pushes keep 12. `StreamStrip.test.tsx`
  (stubbed `/api/replay/status`): RUNNING with `effective_speed: 4` shows "Streaming" and "4× speed"; lag sum of
  `{a: 3, b: 2}` shows "Lag 5 msgs"; `processed_total: 48210` shows "48,210 events"; `failed_total: 2` shows "2 failed";
  no run shows "Idle" and `—` rates; status request failing shows "Pipeline status unavailable".
- [ ] **Step 2: Run** `npm test -- streamRates StreamStrip` → FAIL.
- [ ] **Step 3: Implement** per spec §7.2 table. Keep samples in a `useRef` updated when the query's `dataUpdatedAt`
  changes. Sparkline: inline SVG polyline of per-interval rates, `aria-hidden`, with the rate in text beside it. Analysis
  tile: `Lap N of T analysed` from the dashboard state; second line `N anomalies` from the latest completed run, else
  "Detection not run". Reuse the dot/tone helpers from `components/PipelineStatus.tsx`. Tiles: 4 columns from `md`,
  2×2 below.
- [ ] **Step 4: Run** → PASS.

### Task A4: Race clock

**Files:**
- Create: `frontend/src/utils/raceClock.ts`, `frontend/src/hooks/useRaceClock.ts`
- Modify: `frontend/src/components/race/RaceStrip.tsx` (large clock replaces the "Race time" line)
- Test: `frontend/tests/raceClock.test.ts`, extend `frontend/tests/RaceStrip.test.tsx`

**Interfaces:**
- Produces: `formatClock(seconds: number | null | undefined): string`;
  `useRaceClock(input: { serverSeconds: number | null; ticking: boolean; speed: number; endSeconds?: number }): number | null`.

- [ ] **Step 1: Write failing tests.** `formatClock(null) === "00:00"`, `formatClock(545) === "09:05"`,
  `formatClock(7425) === "123:45"`, `formatClock(59.9) === "00:59"`. Hook (fake timers, `renderHook`): ticking at
  speed 4 from 100 → after 3 s returns 112; a new `serverSeconds` 130 resyncs to 130; drift where local is ahead of
  server by ≤ 2 s holds (no backwards jump), by > 2 s snaps to server; `ticking: false` stays frozen; never exceeds
  `endSeconds`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** `ticking` = run status `RUNNING` and `moment.following`; `speed` = `run.effective_speed ?? 1`;
  `endSeconds` = total race time when known (the last lap's state). RaceStrip shows the clock in a large tabular font
  with the visually-hidden label "Race clock".
- [ ] **Step 4: Run** → PASS.

### Task A5: Full-height assistant, Gemini notice removed

**Files:**
- Modify: `frontend/src/components/assistant/AssistantPanel.tsx`, `frontend/src/components/assistant/Composer.tsx`
- Modify tests: `frontend/tests/AssistantPanel.test.tsx`

- [ ] **Step 1: Write failing tests.** The docked panel's root has classes `xl:sticky xl:top-0 xl:h-screen`; its
  conversation region scrolls (`overflow-y-auto`) and the composer is outside that region; the text
  "Google's Gemini API free tier" is not in the document.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Delete `FREE_TIER_NOTICE` and its paragraph. Panel: flex column full height, header fixed,
  body scrolls, composer pinned. Drawer/sheet behaviour below `xl` unchanged.
- [ ] **Step 4: Run** → PASS.

### Task A6: Page spans and the Driver page picker

**Files:**
- Create: `frontend/src/components/race/DriverCardSelect.tsx`
- Modify: `frontend/src/pages/FanOverview.tsx`, `EngineerOverview.tsx`, `DriverPage.tsx`, `AnomaliesPage.tsx`,
  `AnomalyPage.tsx`, `ReplayPage.tsx`, `AdminPage.tsx`, `ComparePage.tsx` (copy only), `frontend/src/components/race/DriverPicker.tsx`
- Modify tests: `frontend/tests/DriverPage.test.tsx`, `ComparePage.test.tsx`, `DriverPicker.test.tsx`
- Test: `frontend/tests/DriverCardSelect.test.tsx`

**Interfaces:**
- Produces: `DriverCardSelect({ roster: Driver[]; value?: number; onChange(n: number): void; label: string;
  align?: "left" | "right"; exclude?: number })` — card with team-colour gradient (use `readableOn`/`CARD_SURFACE`),
  acronym + native `<select aria-label={label}>`, first name, surname large, team, car number as a faint watermark.
  Used again in Task D1.

- [ ] **Step 1: Write failing tests.** `DriverCardSelect`: choosing "63 RUS" calls `onChange(63)`; shows "George" and
  "Russell" and the team; `exclude` removes that car from the options. Driver page with no driver shows a
  `DriverCardSelect` labelled "Driver"; picking one sets `drivers=63` in the URL (use `LocationProbe`). No text
  "header's driver menu" anywhere in the app (`DriverPicker`, `ComparePage` reasons).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Spans: Fan Overview per spec §7.1 (Takeaways `l`, Result `s`; Race story `s`, Running
  order `s`, Gap chart `s`; Position chart `full`; Tyre strategy `l`, Highlights `s`; Teammates `m`, Sectors `m`).
  Engineer Overview: KPIs `full`, Race pace `l`, Data trust `s`, Strongest anomalies `m`, remaining `m`. Other pages:
  wide cards `full`, pairs `m`. Overview: above the charts, when `drivers` is non-empty, a line
  "Highlighted: BOR, ALB" with a "Clear" button that removes `drivers`.
- [ ] **Step 4: Run** the full frontend suite: `npm run lint; npm run typecheck; npm test; npm run build` → all PASS.

### Task A7: Part A close-out

- [ ] **Step 1:** `npm run dev`, open `http://localhost:5173` at 1440 px and 900 px and 390 px widths (browser devtools):
  sidebar/rail/drawer, assistant full height at 1440, stream strip, clock, both themes. Fix anything broken.
- [ ] **Step 2:** Update `docs/superpowers/handoff.md` (Part A done; Part B next), run `graphify update .`.
- [ ] **Step 3:** Give the user the commit commands for Part A and the Part B prompt (see "Session prompts" at the end).

---

## Part B — Live mode backend (spec §7.4 "Assistant (backend)" and the `up_to_lap` endpoints)

### Task B1: `cut_session` helper

**Files:**
- Create: `backend/app/analytics/cutoff.py`
- Test: `backend/tests/unit/test_cutoff.py` (use `tests/unit/analytics_fixtures.py`)

**Interfaces:**
- Produces: `lap_end_time(ctx: SessionContext, lap: int) -> datetime | None` (the leader's end of lap N: the earliest
  `date_start + lap_duration` among laps numbered `lap`, per spec §7.4 — corrected from "latest" in Part B; None if
  none timed); `cut_session(ctx: SessionContext, up_to_lap: int) -> SessionContext`
  (new object; `laps`, `pits` with `lap_number <= N`; `stints` starting ≤ N, one still running at N left open
  (`lap_end` None — corrected in Part B from "clipped to N");
  `race_control` and `weather` with `date <= lap_end_time(N)`; other fields shared). `up_to_lap >= last lap` returns
  `ctx` unchanged.

- [ ] **Step 1: Write failing tests:** no lap/pit > N after the cut; a stint 5–20 cut at 9 becomes 5–9, a stint
  starting at 12 is gone; a race-control message 1 s after `lap_end_time(9)` is dropped, one at it is kept; cut at the
  last lap returns the same object; the original `ctx` is not mutated.
- [ ] **Step 2: Run** `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider tests/unit/test_cutoff.py` → FAIL.
- [ ] **Step 3: Implement** (dataclasses `replace`).
- [ ] **Step 4: Run** → PASS.

### Task B2: `up_to_lap` on pace, sectors, comparison, anomalies

**Files:**
- Modify: `backend/app/services/race_state_service.py` (`sectors`, `_pace`/`pace`), `backend/app/controllers/sessions.py`,
  `backend/app/controllers/analytics.py` (`driver_comparison`), `backend/app/controllers/anomalies.py` (`list_anomalies`)
  and its repository query
- Test: `backend/tests/integration/test_api_analytics.py`, `test_api_anomalies.py` (add cases)

**Interfaces:**
- Consumes: `cut_session` (B1).
- Produces: query parameter `up_to_lap: int | None = Query(None, ge=1, le=200)` on `GET /api/sessions/{key}/pace`,
  `/sectors`, `GET /api/driver-comparison`, `GET /api/anomalies`. With it: the session context is cut; official
  results are not used (statuses empty, drivers ordered by the running order at lap N); comparison lap pools and
  explicit `laps` are limited to ≤ N (`same_lap` > N → 422 "Lap X hasn't been run yet"); anomalies filtered
  `lap_number <= N`. Per-session caches include the cutoff in their key.

- [ ] **Step 1: Write failing tests** against the synthetic race: `pace?up_to_lap=5` has no `best_clean_lap > 5` and
  every row's `laps <= 5`; `sectors?up_to_lap=5` bests come from laps ≤ 5; comparison `mode=same_lap&laps=7&up_to_lap=5`
  → 422; anomalies `up_to_lap=5` contains no `lap_number > 5`; without the parameter, responses equal today's.
- [ ] **Step 2: Run** those test files → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.

### Task B3: Cut AI context and tool enforcement

**Files:**
- Modify: `backend/app/ai/context.py`, `backend/app/ai/tools/base.py`, `backend/app/ai/tools/race.py`, `laps.py`,
  `analysis.py`, `events.py`, `circuit.py`
- Test: `backend/tests/unit/test_ai_context.py`, `backend/tests/integration/test_ai_tools.py`

**Interfaces:**
- Consumes: `cut_session`, `lap_end_time` (B1).
- Produces: `cut_ai_context(ai: AiContext, up_to_lap: int) -> AiContext` (analytics via `cut_session`; `classes` and
  `windows` with lap ≤ N; `periods` dropped if they start after N, `end_lap` clipped to N; `podium = []`; `lap_count`
  must stay the race total → add field `total_laps: int | None = None` on `AiContext` and have `lap_count` return it
  when set); cached per `(session_key, N)` via `session_cache`. `ToolEnv.cutoff_lap: int | None = None`;
  `require_lap(env: ToolEnv, lap: int) -> None` raises `ValueError(f"Lap {lap} hasn't been run yet; the race is at
  lap {N} of {T}.")` when `lap > N`.

- [ ] **Step 1: Write failing tests.** Unit: `cut_ai_context(ai, 9)` has no class/window with lap > 9, no period
  starting after 9, empty podium, `lap_count == total`. Integration, with `ToolEnv(pool, cut, cutoff_lap=9)`:
  `get_race_result` → `is_error` with message containing "chequered flag"; `get_running_order` lap 20 → error, lap 9 →
  ok; `get_lap_times` result has no lap > 9; `analyze_lap` lap 12 → error; `compare_drivers` never returns a lap > 9;
  `get_anomalies` no lap > 9; `get_race_control` no message after `lap_end_time(9)`; `analyze_race_event` no period
  after 9; `get_sector_benchmark` uses laps ≤ 9. One parametrised test runs every registered tool with default
  arguments and asserts no number > 9 appears under any key named `lap`/`lap_number`/`best_lap`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Tools that read `env.ai` get the cut context for free; DB-reading tools call
  `require_lap` / filter by `env.cutoff_lap`. `get_race_result` raises `ValueError("The official result is published at
  the chequered flag; use get_running_order for the order at lap N.")` when a cutoff is set.
- [ ] **Step 4: Run** → PASS.

### Task B4: Query parameter, prompt, cache key

**Files:**
- Modify: `backend/app/schemas/ai.py` (`AiQuery.cutoff_lap: int | None = Field(None, ge=1, le=200)`),
  `backend/app/controllers/ai.py`, `backend/app/ai/service.py` (`answer_question(..., cutoff_lap: int | None = None)`,
  `_cache_key(..., cutoff_lap)` appends ` [upto N]`), `backend/app/ai/context.py` (`context_block(..., cutoff_lap=None)`)
- Test: `backend/tests/unit/test_ai_prompts.py`, `test_ai_context.py`, `backend/tests/integration/test_api_ai.py`

**Interfaces:**
- Produces: request field `cutoff_lap` on `POST /api/ai/query` and `/query/stream`; `cutoff_lap > lap total` → 422.

- [ ] **Step 1: Write failing tests:** `context_block(..., cutoff_lap=9)` contains "This is lap 9 of 51 and the race is
  still running", "Never state or guess what happens later or the final result", "Start the answer with 'As of lap 9 of
  51'" and no "Official podium"; `_cache_key("who won", [], None, None, cutoff_lap=9) != _cache_key("who won", [], None,
  None)`; API: a question with `cutoff_lap: 9` uses a tool env with `cutoff_lap == 9` (stub model client as existing
  tests do); `cutoff_lap: 99` on a 51-lap race → 422.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** In `answer_question`, when `cutoff_lap` is set use `cut_ai_context` and
  `ToolEnv(pool, ai, cutoff_lap)`.
- [ ] **Step 4: Run** the full backend suite `python scripts/dev.py test` → PASS.

### Task B5: Part B close-out

- [ ] **Step 1:** Update `handoff.md` (Part B done; Part C next), `graphify update .`.
- [ ] **Step 2:** Give the user the commit commands and the Part C prompt. Note: the backend must be redeployed on
  Render (push triggers it) before Part C's live check.

---

## Part C — Live mode frontend (spec §7.4 "State" and "Dashboard")

### Task C1: `useView` and the switch

**Files:**
- Create: `frontend/src/state/view.ts`, `frontend/src/components/layout/ViewSwitch.tsx`
- Modify: `frontend/src/components/layout/Header.tsx`, `frontend/src/components/assistant/AssistantPanel.tsx`
  (header line "Knows: up to lap N" / "Knows: full race")
- Test: `frontend/tests/view.test.tsx`

**Interfaces:**
- Produces: `useView(): { view: "live" | "full"; cutoff?: number; setView(v: "live" | "full"): void }` — `cutoff` is
  `state.data.lap` when `view === "live"` and that lap is below `total_laps`, else undefined. Auto-switch: when the
  replay run's status becomes `COMPLETED` (or the followed lap reaches the total), set `view=full` once per
  `replay_id` (remember handled ids in `sessionStorage`). `ViewSwitch()` = `SegmentedControl` "Live" / "Full race".

- [ ] **Step 1: Write failing tests:** default `view` is live; `?view=full` → full, no cutoff; live at lap 9 of 51 →
  cutoff 9; live at lap 51 → undefined; link `?lap=40` while following a run at lap 9 → the dashboard shows lap 40 is
  the existing behaviour (URL lap wins), so cutoff is 40 and the assistant line reads "Knows: up to lap 40" — the
  assistant always matches what the user sees; run status flips to `COMPLETED` → URL gets `view=full` once; switching
  back to live afterwards stays live; while a run is active in live mode the `LapSlider` can't be dragged past the
  streamed lap (scrubbing back is allowed; modify `frontend/src/components/race/LapSlider.tsx` to take a `maxLap`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.

### Task C2: Assistant sends the cutoff

**Files:**
- Modify: `frontend/src/api/types.ts` (`AiQuery.cutoff_lap?: number`), `frontend/src/state/assistant.tsx` (`ask`
  adds `cutoff_lap` from `useView`), the examples list in `AssistantPanel.tsx`/`Conversation.tsx` (hide saved answers
  in live mode)
- Test: `frontend/tests/assistantState.test.tsx`, `AssistantPanel.test.tsx`

- [ ] **Step 1: Write failing tests:** in live mode at lap 9 a posted query body has `cutoff_lap: 9`; in full mode it
  has no `cutoff_lap`; in live mode no "Saved answer" badge is shown; in full mode they are.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.

### Task C3: Cards cut or locked

**Files:**
- Create: `frontend/src/components/ui/LockedCard.tsx`
- Modify: `frontend/src/components/overview/PositionChart.tsx`, `GapChart.tsx`, `TyreStrategyCard.tsx`,
  `RaceStoryCard.tsx`, `ResultCard.tsx`, `TakeawaysCard.tsx`, `HighlightsCard.tsx`, `TeammateBattlesCard.tsx`,
  `SectorHeatMap.tsx`; `frontend/src/hooks/queries.ts` (`usePace`, `useSectors`, `useAnomalies`, `useComparison`
  accept `upToLap?: number` → `up_to_lap`, included in the query key); engineer cards and driver cards that use them
- Test: `frontend/tests/LockedCard.test.tsx`, extend `FanCards.test.tsx`, `ProgressCharts.test.tsx`, `RaceStory.test.tsx`,
  `TyreStrategy.test.tsx`, `EngineerOverview.test.tsx`

**Interfaces:**
- Consumes: `useView` (C1).
- Produces: `LockedCard({ title: string })` — card with the title, "Revealed at the chequered flag", and a button
  "Show full race" calling `setView("full")`.

- [ ] **Step 1: Write failing tests** (live at lap 9): Result, Key takeaways and Highlights render `LockedCard`; position
  and gap chart data have no lap > 9; tyre strategy bars end at 9; race story lists only moments with lap ≤ 9; teammate
  battles use positions at lap 9 (from the state's order), not the result; `/pace` and `/sectors` are requested with
  `up_to_lap=9`; in full mode everything renders as today and no `up_to_lap` is sent.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.

### Task C4: Driver, Compare (telemetry cards) and Anomalies in live mode

**Files:**
- Modify: `frontend/src/components/driver/DriverSummaryCard.tsx` ("P5 at lap 9"), `DriverLapsCard.tsx`,
  `LapTimesChart.tsx`, `DriverStintsCard.tsx`, `LapAnalysisCard.tsx` (lap choices ≤ N), `frontend/src/pages/ComparePage.tsx`
  (`useComparison(..., upToLap)`; lap inputs ≤ N), `frontend/src/pages/AnomaliesPage.tsx`, `AnomalyPage.tsx`
  (anomaly with lap > N → `LockedCard`)
- Test: extend `DriverPage.test.tsx`, `ComparePage.test.tsx`, `AnomaliesPage.test.tsx`, `AnomalyPage.test.tsx`

- [ ] **Step 1: Write failing tests** (live at lap 9): driver summary shows "P5 at lap 9" and no points; the laps table
  has no lap > 9; comparison request carries `up_to_lap=9`; anomalies request carries `up_to_lap=9`; opening an anomaly
  on lap 30 shows "Revealed at the chequered flag".
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS; then full `npm run lint; npm run typecheck; npm test; npm run build`.

### Task C5: Part C close-out

- [ ] **Step 1:** Local check with `npm run dev` against the deployed backend (Part B pushed): Live at lap 9 — cards
  cut/locked, switch to Full race unlocks. Do not press Ask buttons in automated checks; tell the user to ask "who
  won?" in Live (must decline) and in Full race by hand.
- [ ] **Step 2:** Update `handoff.md`, `graphify update .`; give the user commit commands and the Part D prompt.

---

## Part D — Compare redesign (spec §7.6)

### Task D1: VS cards and Compare button

**Files:**
- Create: `frontend/src/components/compare/VsCards.tsx`
- Modify: `frontend/src/pages/ComparePage.tsx`
- Test: `frontend/tests/ComparePage.test.tsx`

**Interfaces:**
- Consumes: `DriverCardSelect` (A6).
- Produces: `VsCards({ roster: Driver[]; a?: number; b?: number; onPick(side: "a" | "b", n: number): void })`.
  Picking sets `drivers=a,b` in the URL (`replace: false`). Button text `Compare ${surname A} and ${surname B}`;
  disabled with a visible reason when fewer than two, or "Pick two different drivers" if equal. Results section has
  `id="compare-results"`; pressing the button scrolls it into view; a link with both drivers renders results directly.

- [ ] **Step 1: Write failing tests:** two selects labelled "First driver" / "Second driver"; picking 63 then 1 → URL
  `drivers=63,1`; button "Compare Russell and Verstappen" enabled; same car on both sides impossible (other side's
  `exclude`), and a hand-edited link `drivers=63,63` shows "Pick two different drivers"; "VS" badge present.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.

### Task D2: Rivalries in this race

**Files:**
- Create: `frontend/src/utils/rivalries.ts`, `frontend/src/components/compare/RivalriesList.tsx`
- Test: `frontend/tests/rivalries.test.ts`

**Interfaces:**
- Produces: `interface Rivalry { a: number; b: number; title: string; reason: string }`;
  `rivalries(results: SessionResult[], order?: OrderEntry[], max = 6): Rivalry[]` — in order: P1 vs P2 ("Fight for the
  win · 0.196 s at the flag"), the closest finishing gaps between classified neighbours ("0.740 s apart at the flag"),
  then teammate pairs ("Haas teammates · 0.740 s apart" or "· one retired"), no duplicate pair. With `order` (live
  mode) gaps and positions come from the running order at lap N and reasons say "at lap N". Reuse `pairTeammates` from
  `TeammateBattlesCard.tsx`.

- [ ] **Step 1: Write failing tests:** fixture results → first rivalry is P1/P2 with the formatted gap; no pair appears
  twice; at most 6; a DNF in a teammate pair → reason contains "retired"; with `order` reasons contain "at lap 9".
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS. `RivalriesList`: rows with two team-colour dots, title, reason,
  chevron; clicking a row sets both drivers.

### Task D3: Head-to-head and This race in numbers

**Files:**
- Create: `frontend/src/utils/raceNumbers.ts`, `frontend/src/components/compare/HeadToHeadCard.tsx`,
  `frontend/src/components/compare/RaceNumbersCard.tsx`
- Test: `frontend/tests/raceNumbers.test.ts`, extend `ComparePage.test.tsx`

**Interfaces:**
- Produces: `interface MetricRow { label: string; a: number | null; b: number | null; display: [string, string];
  better: "a" | "b" | "tie" | null; lowerIsBetter: boolean }`;
  `raceNumbers(a: number, b: number, data: { results?: SessionResult[]; pace?: Pace; progress?: RaceProgress; cutoff?: number }): MetricRow[]`
  — rows in order: Finish (or "Position at lap N"), Places gained since lap 1, Points (omitted in live), Best clean lap,
  Median clean lap, Consistency (std, s), Pit stops (stints − 1), Laps led; a row where both sides are null is omitted.

- [ ] **Step 1: Write failing tests:** P1 vs P2 → Finish `better: "a"`, `lowerIsBetter: true`, display `["P1","P2"]`;
  best clean lap 104.916 vs 105.112 → display `["1:44.916","1:45.112"]`, better "a"; a retired driver → Finish display
  "DNF" and `a: null`; equal values → `better: "tie"`; with `cutoff: 9` no Points row and the first label is
  "Position at lap 9". Head-to-head card: "Russell finished ahead", "P1 – P2", gap sentence; with a retired driver
  "Verstappen retired on lap N".
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Bars: each row a centred label, values at the ends, two bars growing from the centre in
  each team's readable colour; the better side full opacity, the other muted; ties both full; text carries the values
  so colour isn't the only signal.
- [ ] **Step 4: Run** → PASS.

### Task D4: Page assembly and close-out

**Files:**
- Modify: `frontend/src/pages/ComparePage.tsx`

- [ ] **Step 1:** Order per spec §7.6: VsCards (`full`), Compare button, RivalriesList (`full`), then inside
  `#compare-results`: HeadToHeadCard (`full`), RaceNumbersCard (`full`), then the existing LapsCompared, Delta, Traces,
  Segments, Corners cards (`full`). Live mode passes `cutoff` / `order` through.
- [ ] **Step 2:** Full frontend suite `npm run lint; npm run typecheck; npm test; npm run build` → PASS.
- [ ] **Step 3:** `npm run dev`, check Compare at 1440 / 390 px in both themes.
- [ ] **Step 4:** Update `handoff.md` (redesign done), `graphify update .`; give the user the commit commands, and
  suggest running `/code-review` on the whole change before the interview.

---

## Session prompts (give the user the next one at the end of each Part)

- **Part A:** `Execute Part A of docs/superpowers/plans/2026-12-03-live-demo-redesign.md (spec: docs/superpowers/specs/2026-12-03-live-demo-redesign-design.md) using superpowers:executing-plans. Don't commit; give me the git commands and the next prompt at the end.`
- **Part B:** same sentence with "Part B" (Docker Desktop must be running for backend tests).
- **Part C:** same with "Part C" (Part B must be pushed and deployed on Render).
- **Part D:** same with "Part D".
