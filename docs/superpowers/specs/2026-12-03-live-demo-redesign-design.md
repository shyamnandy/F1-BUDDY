# Live demo redesign: new frame, Live mode, Compare (design)

Date: 2026-12-03. Status: awaiting approval.

## 1. Intent

F1 Buddy is built around one race, the 2026 Baku Grand Prix. Its purpose is to **demonstrate how live-streamed
telemetry is analysed and interpreted**: data arrives from the producer, flows through Kafka into the database, gets
analysed, and the assistant interprets it. It is the showcase for the Motorq interview (11 or 12 Dec 2026).

Today the site shows a finished race. The stream is buried in the Data trust and Replay cards, the assistant knows the
whole race at any lap, and the layout (page links in a row, race strip and slider across the full width, the assistant
starting half-way down) doesn't read as a dashboard. This redesign makes the stream visible, makes the race unfold lap
by lap, and limits the assistant to what has arrived, until the race is over.

## 2. Goals

1. A new frame: left sidebar with an F1 Buddy logo and the page links; a Velora-style top area (page title, status
   chip, controls); a strip showing the stream; a race clock; the assistant docked full height on the right; cards in a
   bento grid.
2. Live mode: while the race "runs", the dashboard and the assistant know only the laps up to the current lap. A
   Live / Full race switch unlocks everything; the race finishing switches to Full race by itself.
3. A Compare page rebuilt around two VS driver cards, rivalries from this race, a head-to-head result and "This race in
   numbers", with the existing lap-against-lap telemetry cards below.
4. The driver selection leaves the top bar ("Add driver" dropdown and the chips); the Gemini free-tier notice leaves
   the assistant.

## 3. Non-goals

- More than one race; season data (points, wins, poles across a season); rivalries across years.
- A real live feed. The race is a recording played back through the real pipeline, and the site says so ("Live
  replay").
- Recomputing final-only analysis (takeaways, highlights) "as of lap N": those cards are locked in Live mode instead.
- Mobile-first redesign: small screens must keep working (drawer patterns), but the design is judged on a laptop.

## 4. Anti-goals (failure even if it works)

- The assistant in Live mode states or hints at anything after the current lap: the winner, a later Safety Car, a
  later retirement. A leak defeats the demo.
- Any number on the stream strip that isn't real: no fake motion, no invented rates. Idle means idle.
- Copying the reference images: Velora, the AI-spend dashboard and the head-to-head screenshots are inspiration for
  organisation only. The look, the logo and the colours stay ours.
- Breaking what works today: links keep their query string, the lap slider, Ask about this, the full-page assistant,
  admin replay control, light and dark themes, the WCAG contrast rules in `index.css`.

## 5. Constraints

- $0 hosting (Vercel + Render free tier + Aiven + Supabase + Gemini free tier). Render sleeps: first load about 45 s.
- One session in the database (Baku race, session 11377 in production); the full race is already stored, so "live" is
  a cut at the current lap, not an empty database filling up.
- The replay is started by an admin (Admin page, replay control). Without a run, the stream strip shows idle and Live
  mode cuts at the slider's lap.
- Frontend: React + Vite + Tailwind v4 tokens in `frontend/src/index.css`, React Query hooks in
  `frontend/src/hooks/queries.ts`, URL state in `frontend/src/state/urlState`. Backend: FastAPI, Python analytics.
- Existing tests (Vitest, pytest) stay green; new behaviour gets tests. The user commits; nothing is committed for them.

## 6. Approaches considered

**Frame.**
- **A. Three full-height columns (picked).** `sidebar | main | assistant`; sidebar and assistant stay put while the
  middle scrolls; race strip and slider live in the middle column only. Cards on a 12-column grid with spans.
  Picked: it is the only way to get the assistant top to bottom and the bento layout without fighting the grid.
- B. Keep the current frame, pin the assistant with `position: fixed` and bolt a sidebar on. Less rewriting, but it
  fights the current grid and the cards stay in even two-column rows. Rejected.

**Live cutoff for the assistant.**
- **Server-enforced cutoff (picked).** The query carries the lap the dashboard is on; the server builds a copy of the
  race context cut at that lap and every tool reads from it or enforces the lap. Nothing after lap N can reach the model.
- Prompt-only instruction ("pretend it's lap N"). Rejected: the tools and the cached summary still hold the result;
  the model would leak it.
- Client-side filtering. Rejected: the tools read the database on the server.

**Compare data.** This race only (picked by the user) versus a season API (Jolpica). Rejected by the user: the project
is one race.

## 7. Design

### 7.1 Frame (`AppShell`, `Header`, new `Sidebar`)

Layout from `xl` (≥1280 px):

```
┌──────────┬───────────────────────────────────────────┬──────────────┐
│ ◆ F1     │ Race overview      ● Live replay · Baku 2026 │ ✦ Race       │
│   Buddy  │ subtitle            [Fan|Race Engineer] ☾    │   assistant  │
│          │ ┌Producer┐┌Kafka┐┌Processed┐┌Analysis┐      │              │
│ Overview │ └────────┘└─────┘└─────────┘└────────┘      │  full height │
│ Driver   │ 16:18  Lap 9/51  ● Green  weather           │  own scroll  │
│ Compare  │ ●━━━━━━━━━━━━━━━━━━━━━━━━━━━━ lap slider    │              │
│ Anomalies│ ┌───────────┬───────┬───────┐               │              │
│ Replay   │ │           │       │       │  bento grid   │              │
│ Assistant│ ├─────┬─────┴───────┼───────┤               │              │
│          │ │     │             │       │               │ [Ask…]       │
│ Admin    │ └─────┴─────────────┴───────┘               │              │
└──────────┴───────────────────────────────────────────┴──────────────┘
```

- **Sidebar** (new `components/layout/Sidebar.tsx`): logo and wordmark "F1 Buddy" at the top; the page links from
  `nav.ts` with an icon each (Overview, Driver, Compare, Anomalies, Replay, Assistant); Admin pinned at the bottom.
  Active link: filled pill (`bg-accent-fill text-white`) plus `aria-current`, as today. Links keep the query string.
  Width 232 px at `xl`; 72 px icon-only rail at `lg` (labels as tooltips / `aria-label`); below `lg` it is a drawer
  opened from a menu button in the top bar. Sticky, full viewport height.
- **Logo**: our own SVG mark, inline in `Sidebar.tsx` (reused as favicon). Idea: a rounded tile in the accent colour
  holding a stylised speed trace (a line that dips into a corner and climbs out) ending in a live dot. Works in light
  and dark. Builder's call on the exact drawing; it must not resemble the F1 logo or any team's.
- **Top bar** (rewritten `Header.tsx`, now inside the middle column): left, the page title (from `nav.ts`) with a
  one-line subtitle, and the **status chip**: `● Live replay · Baku 2026 · Lap 9/51` while a run is active, `Replay
  paused` when paused, `Historical replay` when idle, `Race finished` after the last lap. Right: Fan / Race Engineer
  switch, the Live / Full race switch (§7.4), the theme button, and below `xl` the Assistant button.
  Removed: the session `<select>` (the app picks the one session, as it already does by default; the URL `session`
  parameter keeps working), the `DriverSelect` and its chips.
- **Stream strip** (§7.2) and **race strip with clock** (§7.3) sit under the top bar; then the `LapSlider`. All three
  are in the middle column only.
- **Assistant column**: from `xl` the `AssistantPanel` is a sticky grid column `top: 0; height: 100vh`, its own scroll,
  composer pinned at the bottom. Below `xl` it stays a drawer / full-screen sheet exactly as today (inert background).
  The full-page `/assistant` route keeps working without the docked column.
- **Bento grid**: the cards grid becomes 12 columns from `lg` (one column below). `Cell` gains a `span` prop:
  `"s"` = 4, `"m"` = 6, `"l"` = 8, `"full"` = 12 (the current `wide` maps to `"full"`). Each page sets spans so rows
  mix sizes. Suggested Fan Overview: Takeaways l + Result s; Race story s + Running order s + Gap chart s; Position
  chart full; Tyre strategy l + Highlights s; Teammates m + Sectors m. Builder may adjust for balance; the rule is "no
  row of identical halves unless the content is a pair".
- **Gemini notice**: delete `FREE_TIER_NOTICE` and its rendering from `Composer.tsx`.

### 7.2 Stream strip (new `components/stream/StreamStrip.tsx`)

Four tiles, data from `useReplayStatus()` (public `GET /api/replay/status`, polled every 5 s) and the dashboard state.

| Tile | Main value | Second line | Source |
|---|---|---|---|
| Producer | `● Streaming` / `Paused` / `Idle` / `Offline` | `4× speed` | `producer.alive`, `run.status`, `run.effective_speed` |
| Kafka | `Lag N msgs` | sparkline of events/s | `consumer.broker_connected`, sum of `consumer.lag` |
| Processed | `48,210 events` | `+120/s` (and `N failed` if > 0) | `consumer.processed_total`, `consumer.failed_total` |
| Analysis | `Lap 9 of 51 analysed` | `3 anomalies` or `Detection not run` | dashboard lap; latest completed detection run |

- Rates are deltas between consecutive polls divided by elapsed time; the last 12 samples (one minute) feed the
  sparkline, kept in memory only. A missing or reset counter gives no rate ("—"), never a negative or invented one.
- Idle (no active run): tiles greyed, rates "—", no sparkline motion. Offline (status request failed): one line
  "Pipeline status unavailable" with retry, as `ErrorState` does.
- Colour only on the status dot; words carry the meaning (same rule as `PipelineStatus.tsx`). Reuse its helpers.
- Shown on every page except Admin and the full-page Assistant. Collapses to a 2×2 grid on narrow screens.

### 7.3 Race clock

- Shown large in the race strip: `MM:SS`, minutes zero-padded to two digits and allowed past 99 (00:00 to about
  200:00), seconds 00–59. Replaces the current small "Race time" text in `RaceStrip.tsx`.
- Source of truth: `state.race_time_s` from `GET /sessions/{key}/state` (already computed from the replay clock).
  Between polls the clock ticks locally once a second by `effective_speed` seconds of race time, and resyncs to the
  server value at each poll (never jumps backwards by more than the drift; if the server is behind by > 2 s, snap).
- 00:00 before the run starts; frozen when paused, when no run is active, or when the user is scrubbing the slider (it
  then shows the race time at the chosen lap); stops at the race's final time at the chequered flag.

### 7.4 Live mode

**State.** A view mode `live` | `full`, held in the URL as `view` (not `mode`, which Compare already uses).
- Default `live`. The cutoff lap N is the lap the dashboard shows (`state.data.lap`): it follows the stream while a run
  is active and the slider otherwise. The slider can't go past the stream's lap while following; scrubbing back is
  allowed (N becomes the scrubbed lap).
- When the run reaches the last lap / completes, the mode switches to `full` once (not again if the user switches back).
- `full`: no cutoff anywhere; the site behaves as today.
- The switch sits in the top bar and is mirrored in the assistant header ("Knows: up to lap 9 · Full race").

**Assistant (backend).**
- `AiQuery` (`schemas/ai.py`) gains `cutoff_lap: int | None` (1–200, validated ≤ total laps). The frontend sends it in
  Live mode; omitted means full race.
- `context.py`: a function that returns a copy of `AiContext` cut at lap N: laps and lap classes with
  `lap_number ≤ N`, race periods clipped to N, race-control and events up to the end time of the leader's lap N,
  official results removed, `lap_count` kept as the race total so it can say "lap 9 of 51". Cached per (session, N).
- `ToolEnv` gains `cutoff_lap`. Tools that read the database enforce it: race result → refuses with "The official
  result is published at the chequered flag; use the running order at lap N"; running order clamps to ≤ N; lap times,
  lap analysis, compare drivers, telemetry/channel tools reject laps > N with a clear tool error; anomalies filtered to
  `lap ≤ N`; race control / events filtered by time; sector benchmark computed from laps ≤ N. Every tool gets a test
  that a lap after N never appears in its result.
- System prompt in Live mode: "This is lap N of 51 and the race is still running. You only have data up to the end of
  lap N. Never state or guess what happens later or the final result. Start the answer with 'As of lap N of 51'."
- The answer cache key includes the cutoff. Saved answers and example questions that need the full race are hidden in
  Live mode (frontend filters them; the examples endpoint may mark which ones are full-race).

**Dashboard (frontend; endpoints gain `up_to_lap` where they compute over the whole race).**

| Card / page | In Live mode |
|---|---|
| Position chart, Gap chart, Tyre strategy | drawn only to lap N (drop later points) |
| Race story | moments with `lap ≤ N` |
| Running order | unchanged (already at lap N) |
| Result, Key takeaways, Highlights | locked: "Revealed at the chequered flag", with the switch to Full race as a link |
| Sector times, Teammate battles, Engineer KPIs, Race pace, Strongest anomalies | computed over laps ≤ N (`up_to_lap` on `/sectors`, `/pace`, `/anomalies`); teammate battles use positions at lap N, not the result |
| Driver page | summary shows "P5 at lap N" instead of result; lap lists and charts ≤ N |
| Compare | lap pools for fastest / median clean ≤ N (`up_to_lap` on `/driver-comparison`); "This race in numbers" as of lap N, points hidden |
| Anomalies | list ≤ N; an anomaly after N opened by link shows the lock |
| Replay / Admin | unchanged |

The builder may decide per endpoint whether the cut happens server-side (`up_to_lap`) or client-side, as long as no
post-N value is drawn. Server-side is preferred wherever the value is an aggregate (pace, sectors, comparison).

### 7.5 Driver selection without the top bar

- The `drivers` URL parameter stays (links, Back, the assistant's "Asking about" line, chart emphasis keep working).
- Driver page: a driver card at the top with a dropdown (same look as a Compare VS card, single). Replaces the
  "pick here or in the header" picker.
- Overview: clicking rows in the running order selects or deselects drivers, as now. A small "Highlighted: BOR, ALB ×"
  line above the charts clears them.
- All copy that says "in the header's driver menu" is removed.

### 7.6 Compare page

Top to bottom:

1. **VS cards**: two cards side by side with a round "VS" badge between. Each: acronym + dropdown (all drivers of the
   race), first name, surname large, team, the car number as a large faint watermark, a soft gradient in the team
   colour (via `readableOn` / `CARD_SURFACE` for contrast). Picking writes `drivers` in the URL.
2. **Compare button**: full width, accent fill, "Compare Verstappen and Leclerc". Before both are chosen it is
   disabled with the reason. Pressing it scrolls to and reveals the results (the URL is already set, so a shared link
   opens results directly).
3. **Rivalries in this race**: a list built from race data. Each row: two team-colour dots, "Russell vs Verstappen",
   a line saying why: the fight for the win ("0.196 s at the flag"), the closest finishing gaps, and each teammate pair
   ("Haas teammates, 0.740 s apart"). About six rows. Clicking fills both cards. In Live mode the reasons use positions
   and gaps at lap N.
4. **Head-to-head result**: who finished ahead (or is ahead at lap N), positions, gap, one sentence ("Russell finished
   0.196 s ahead of Verstappen after starting behind him").
5. **This race in numbers**: mirrored bars per metric, each side in its team colour, the better side full strength
   and the other muted, labels in the middle. Metrics from existing data: finish position, places gained since lap 1,
   points, best clean lap, median clean lap, consistency (std of clean laps), pit stops, laps led. Only metrics both
   drivers have are drawn; a missing value shows "—".
6. The existing **Laps compared, Delta, Traces, Segments, Corners** cards follow, unchanged apart from the spans and the
   Live cutoff.

## 8. Order of work (each step deployable on its own)

1. Frame: sidebar + logo, top bar + status chip, stream strip, race clock, full-height assistant, bento spans, header
   pickers out, Gemini notice out, Driver page picker.
2. Live mode: backend cutoff (context, tools, prompt, cache key, `up_to_lap` endpoints), view switch, cards cut or
   locked.
3. Compare redesign.

If time runs short before the interview, step 3 is the one to trim.

## 9. Testing

- Frontend (Vitest): sidebar links keep the query string and mark the current page; status chip states; stream strip
  rates from two polls, idle and reset-counter cases; clock formatting (00:00, 09:05, 123:45), ticking by speed,
  freezing and resync (fake timers); view switch and auto-switch to Full race; each locked card; Compare rivalries
  and metrics from fixture results.
- Backend (pytest): cut context contains no lap > N and no results; every tool refuses or filters laps > N; prompt
  carries the cutoff; cache key differs by cutoff; `up_to_lap` endpoints.
- Manual on Vercel: start a replay from Admin, watch the strip, clock and cards advance; ask "who's leading?" and "who
  won?" in Live mode (the second must decline); switch to Full race and ask again. Never press Ask buttons in automated
  checks.

## 10. Calls made by Claude (correct any)

- Race clock follows race time (scaled by replay speed), not wall-clock time.
- URL parameter name `view` for Live / Full race.
- Live is the default mode; auto-switch to Full race once at the flag.
- Final-only cards are locked in Live mode, not recomputed.
- The stream strip is hidden on Admin and the full-page Assistant.
- Sidebar collapses to an icon rail at `lg` and a drawer below.
- Logo drawing and the exact bento spans are left to the builder within the rules above.
