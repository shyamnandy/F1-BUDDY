# Phase 8 design: the dashboard, two personas and the race engineer panel

Date: 2026-11-30. Agreed in conversation with the project owner; calls I made are marked *(builder's call)*.
Builds on spec §13 (frontend), §11 (assistant), §12 (API) and the verification notes.

## 1. Intent

A polished F1 analysis product, not a demo, with its own F1 identity. The layout borrows one idea from fleet
dashboards: an always-available AI panel docked next to data cards. It serves two kinds of user:

- **Fan:** wants to understand and enjoy the race: who won, what happened, who beat whom, explained simply.
- **Race Engineer:** wants to find where performance is lost and why, with evidence and stated limits.

Both see the same public, historical data. The persona changes what the dashboard leads with and how the
assistant answers, never what data is accessible. The platform is deliberately **specific**: it answers questions
about the loaded session very well and declines everything else.

What success looks like:
- A first-time visitor lands on a dashboard that shows the race at a moment: lap, race time, flag status, weather
  and location.
- Within a minute or two they find an insight.
- They can ask the assistant about whatever they are looking at.

## 2. Goals, non-goals, anti-goals

**Goals**
- Every page in spec §13 works on real APIs, with loading, empty, error and "waking the backend" states.
- The two personas, the two themes, and the docked assistant on every page.
- Insight-first presentation: key takeaways, context on every number, classic F1 analysis charts, linked views,
  shareable links, provenance badges and accessibility.

**Non-goals**
- User accounts for fans or engineers. The persona is a preference, not a permission.
- A real track map. GPS data isn't ingested, and the licence of the circuit-outline file is unknown.
- New data sources beyond the official classification already added.

**Anti-goals** (a failure even if it works)
- Anything presented as live F1 data. Always "Historical replay".
- Numbers without provenance, or derived values presented as official.
- An assistant that answers everything, diagnoses mechanical faults, or says what a team should have done.
- Copying another product's look or branding.

## 3. Constraints

- **Stack (spec §3):** React, TypeScript, Vite, Tailwind CSS, Recharts, React Router, TanStack Query. No component
  library (shadcn, Radix and similar count as extra technology). `VITE_API_BASE_URL` is the only build-time variable.
- **$0 hosting:** Render's free backend sleeps (show "Waking up the backend, up to about a minute"), has 0.1 CPU,
  and computes everything server-side. Charts never exceed 2,000 points.
- **Honesty rules (spec §0.4):** historical replay only, no mechanical diagnosis, strategy optimisation or
  guaranteed gains. Python computes and the LLM explains.
- **Admin token** in memory, falling back to sessionStorage; never in source or localStorage.
- **Styling:** the `apple-hig-designer` skill (web parts: type scale, spacing, depth, motion, accessibility,
  light and dark) and the `dataviz` skill for charts.

## 4. Approaches considered

1. **Frame first, then vertical slices on real data (chosen).** The shell comes first: header, race strip,
   persona and theme switches, docked assistant. Then one slice of pages at a time. Each slice adds only the
   backend it needs and is checked in a browser on the Azerbaijan race before the next. *Why:* a working
   product early, and APIs shaped by real screens.
2. **Backend first, then all UI.** Rejected: APIs designed before the screens tend to need rework, and nothing is
   visible until late.
3. **Fan experience end to end, then Engineer.** Rejected: most pages serve both personas at different depths,
   so splitting by persona builds shared parts twice.

## 5. Decisions taken with the owner

### 5.1 Personas
- A segmented control, **Fan | Race Engineer**, at the **top left**. Fan is the default on a first visit; the
  choice is remembered in the browser (localStorage) and reflected in the URL.
- One control drives the dashboard *and* the assistant. The assistant panel shows a read-only line,
  "Answering as: Fan · switch".
- Engineer goals are stated honestly (see the segment sets in §7).

### 5.2 Themes
- Both themes are designed: **Pit Wall** (dark graphite, so team and tyre colours carry the screen) and
  **Paddock** (light, calm, white cards with gentle depth). See the mockups in `.superpowers/brainstorm/`.
- The theme follows the device setting until the user flips the **sun/moon button** in the header; that choice
  is remembered. Team and tyre colours are contrast-checked in both themes.

### 5.3 The race at a moment
- **During a replay run,** the dashboard follows the replay clock (`/api/replay/status` → `replay_clock`),
  polling every 2 s.
- **Otherwise,** a **lap slider** scrubs the race (lap 1 to the last lap) and every card updates to that lap.
  Safety Car laps are shaded on the slider.
- **Race strip** (shared): circuit and location, session and date · **Lap N / total** · race time elapsed ·
  track status (Green / SC / VSC / Red, plus the latest race-control message) · weather at that moment (air and
  track temperature, rain, wind) · a **HISTORICAL REPLAY** badge.

### 5.4 Header
Left to right:
- persona switch · session picker;
- **driver dropdown:** one driver opens the Driver page, two open Driver Comparison;
- (right) brand · theme button · admin entry.

The race strip and lap slider sit below.

### 5.5 Results and running order
- **Official classification** from OpenF1 `session_result` (already ingested; `GET /api/sessions/{key}/results`)
  for winner, positions, gaps, retirements, penalties and points.
- **Lap-by-lap order** derived from summed official lap times. A car ranks by laps completed, then by cumulative
  time at that lap. It is labelled "order on track, from lap times; penalties appear in the final
  classification". (Verification notes §12: line-crossing timestamps put the winner second.)

### 5.6 Pages

| Page | Fan | Race Engineer |
|---|---|---|
| **Overview** | Key takeaways · result / running order at the lap (team colours, tyre, tyre age, stops) · race story timeline (clickable moments) · tyre strategy bars · teammate battles · highlights (fastest lap, top speed, biggest moment) | Key takeaways · KPI cards (clean laps analysed, race periods, anomalies by severity, braking resolution) · pace table (best, median, consistency, laps excluded) · lap-time trend for selected drivers · race-event impact · strongest anomalies · data trust (replay progress, consumer lag, dead letters, provenance) |
| **Driver** (replaces Lap Analysis) | "Their race": result, story, tyres and stops, against the teammate in plain words, their unusual moments simply | Summary with rank in the field · lap-by-lap with degradation per stint and excluded laps with reasons · teammate gap per sector and zone · the car's telemetry against the field (speed traps, full-throttle share, braking points and minimum speeds per turn, RPM by gear) · stints and pace around stops and Safety Cars · anomalies |
| **Driver Comparison** | Where one beat the other, in plain words, with the delta chart | Delta vs distance; overlaid speed, throttle and brake with zone markers; sector and segment table; conditions; limitations |
| **Anomalies** | Unusual moments, explained | Filterable list (driver, lap, type, severity, situation); detail with the speed segment against the baseline |
| **Replay / Telemetry** | Banner "Historical replay — not live data"; run status; charts up to the replay clock | The same, plus checkpoint vs persisted progress, consumer lag, inserted vs duplicates, charts for speed, RPM, throttle, brake and gear ("DRS not used in 2026") |
| **Assistant, full page** | Example questions with saved answers; the conversation | The same, engineer-shaped |
| **Producer Control** (admin) | — | Login; producer online/offline (controls disabled when offline); session, mode, speed (effective speed shown), driver subset; start/pause/resume/stop; command results; progress; errors; run history; purge a session (with confirmation) |

The Overview's two persona variants are the only page that differs in *content*. The other pages show the same
material at a persona-appropriate depth and wording.

### 5.7 Insight features (all four groups agreed)
1. **Insights, not just numbers.**
   - Key takeaways per persona: Python-generated sentences, never LLM, each linking to its evidence.
   - Context on every number: rank ("P2 of 22"), versus field median or teammate, and named directions
     ("0.4 s faster") instead of signs.
   - **"Ask about this"** on every card opens the assistant with the card's question and context.
2. **Classic F1 charts**, each badged "official" or "derived from lap times":
   - gap to leader over laps; position chart lap by lap; tyre degradation (lap time vs tyre age per stint, with
     the trend); sector heat map (best times highlighted);
   - a **track strip**: the lap as a straight line 0–6 km with turn markers, coloured by time gained or lost.
3. **Linked views.**
   - Selecting a driver highlights them everywhere; a race-story moment moves the slider and opens the right
     chart; an anomaly opens its detail.
   - **Shareable URLs** carry session, persona, lap and drivers.
4. **Trust and polish.**
   - Provenance badges (official, derived, approximate ~22 m) and hover definitions (clean lap, Safety Car,
     robust z).
   - Skeletons, empty and error states.
   - Accessibility: charts readable without colour (labels, dashed line for a teammate), a data-table view of
     every chart, keyboard navigation, reduced motion.
   - Tabular numbers and consistent units (m:ss.sss, km/h, rpm, %).
   - Responsive: ≥1280 px has three columns with the docked panel; 768–1279 px has the panel as a drawer; under
     768 px is a single column with the panel as a full-screen sheet *(builder's call)*.

## 6. Backend additions (only what the slices need)

| Endpoint | Purpose | Slice |
|---|---|---|
| `GET /api/sessions/{key}/state?lap=N` (or `at=` a replay-clock time) | Race strip and running order at a moment: lap, race time, flag status and latest race-control message, weather, order with gaps, compound, tyre age, stops, fastest lap so far. Computed in Python in one request | 1 |
| `POST /api/ai/query` gains `persona` and `page` context | Persona-shaped answers; persona in the cache key and in `ai_query_log` (new column) | 1 |
| AI tools `get_race_result`, `get_running_order`, `get_race_control` | Results, derived order at a lap, race-control messages (penalties, investigations, retirements, flags) | 1 |
| `GET /api/ai/examples?persona=` | Example questions per persona, each with its saved answer and date (from verified answers in `ai_query_log`) | 1 |
| `GET /api/sessions/{key}/takeaways?persona=` | Deterministic key takeaways, each with an evidence link | 2 |
| `GET /api/sessions/{key}/race-progress` | Per driver per lap: cumulative time, derived position, gap to leader (gap and position charts) | 2 |
| `GET /api/sessions/{key}/sectors` | Best and median sector times per driver (heat map) | 2 |
| `GET /api/sessions/{key}/drivers/{n}/summary` | Driver page: result, ranks in the field, consistency, degradation per stint, teammate gap (via the comparison service), stints and stops, anomaly counts, telemetry ranks | 3 |
| `POST /api/producer/start|pause|resume|stop`, `GET /api/producer/status|runs|commands/{id}`, `DELETE /api/admin/sessions/{key}` | Admin producer control through the Phase 2 command queue (202 `{command_id}`, 503 when the worker is offline); batched purge | 5 |

All read endpoints follow the existing conventions: error envelope, 404 for unknown sessions, bounded queries,
named directions instead of signs, and provenance on derived values.

## 7. Assistant scope per persona

Shared rule: one scope (what this session's data can answer). Each persona has **featured segments** (example
questions, dashboard cards) and an **answer style**. A question from the other persona's list is answered in
the current style; a fan asking something deeply technical gets a simple answer plus "switch to Race Engineer
for the full breakdown". Out-of-scope questions get a one-line decline and what *can* be answered.

**Fan segments:** result and podium · the race story · battles and rivalries (from this race's data) · tyres and
strategy story · highlights and records · explain it simply (tied to this race).
**Style:** the story first in 2–4 plain sentences, few numbers, labels "What happened / Possibly why".

**Race Engineer segments:** pace and degradation · time-loss breakdown · corners and braking · straight-line
behaviour (with "energy deployment isn't in the data") · consistency and anomalies · race events and strategy
outcomes · data trust.
**Style:** answer first, then Observed / Correlated / Possible explanation, with zones, metres, km/h and
limitations.

**Out of scope (both):** predictions and betting · "what they should have done" · mechanical diagnosis · setup,
energy deployment, team radio, quotes · other sessions, seasons, trivia · anything unrelated.

**System prompt and cache:** persona-specific prompt sections; `ANSWER_VERSION` bumped. The golden eval gains
persona and out-of-scope questions and is re-run before the model defaults are fixed.

## 8. Frontend architecture

- **Routes:** `/` Overview · `/driver/:number` · `/compare?a=&b=&mode=&laps=` · `/anomalies` and
  `/anomalies/:id` · `/replay` · `/assistant` · `/admin`.
- **Shared URL state:** `session`, `persona`, `lap`, `drivers`, `theme` override. That makes views shareable and
  lets the back button work.
- **Data:** TanStack Query hooks per endpoint; the race-state query keyed by session and lap; 2 s polling only
  during a run.
- **Design tokens:** CSS variables per theme (Tailwind 4 `@theme`) for surfaces, text, lines, accent, the
  severity colours, and tyre colours (Soft, Medium, Hard, Intermediate, Wet). Team colours come from OpenF1.
- **Components (our own):** Card, KPI tile, Badge (provenance and severity), SegmentedControl, LapSlider,
  DriverChip and DriverSelect, TyreIcon, RaceStrip, AssistantPanel (dock, drawer and sheet), "Ask about this"
  button, Skeleton, EmptyState, ErrorState, WakingBanner, and chart wrappers on Recharts.
- **Charts:** team colours, with the second driver of a team dashed; tabular axes; every chart has an accessible
  name and a "show as table" view; series come capped at 2,000 points from the API.

## 9. Testing and exit

- **Backend:** pytest for every new endpoint and tool, test first, on the recorded and synthetic sessions with
  hand-known values; the full suites stay green.
- **Frontend:** Vitest + React Testing Library per component and page, with API fixtures, covering the loading,
  empty, error and waking states, the persona switch, the theme switch and keyboard navigation of the main
  controls.
- **Browser check per slice** on the real Azerbaijan race (the Playwright container as in Phase 4): screenshots
  in `docs/screenshots/`, no console errors.
- **Exit (spec §19):** frontend tests pass; every page works on real APIs.

## 10. Slices

1. **The frame:** app shell, header, race strip, lap slider, persona and theme switches, docked assistant (with
   persona, context, states and examples), design tokens, base components; backend `state`, AI persona, three
   tools, examples.
2. **Overview** in both personas: takeaways, the classic charts that live there (position, gap, tyre strategy,
   sector heat map), linked selection.
3. **Driver page and Driver Comparison:** driver summary endpoint, degradation, teammate gap, track strip.
4. **Anomalies and Replay/Telemetry.**
5. **Producer Control and admin:** producer endpoints, purge, login.
6. **Polish:** accessibility pass, responsive layouts, empty and error states everywhere, "Ask about this" on
   every card.

## 11. Calls I made, and what's left to the builder

**My calls** (owner to check):
- the responsive breakpoints;
- the persona in localStorage plus the URL, and the admin token in memory then sessionStorage;
- purge included in Producer Control, behind a confirmation;
- saved example answers come from verified, cached real answers, generated once with the fallback model;
- key takeaways are deterministic templates;
- the product name stays "Telemetry Intelligence" (from the spec title) until the owner picks another.

**Left to the builder:**
- exact token values beyond the mockups;
- chart micro-design (within the `dataviz` skill);
- copy wording;
- the starter set of takeaway templates (winner and margin, fastest lap, biggest gainer, Safety Car effect,
  teammate winners, notable moment).

**Open items outside this phase:**
- the Phase 7 golden eval for the primary models (Gemini overloaded today);
- how Render passes the client IP (verification notes §7).
