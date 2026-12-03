# Handoff: live demo redesign, Parts A–D done (the redesign is complete)

Updated: 2026-12-03 (Thu), after Part B of the live demo redesign. Written so a fresh Claude Code chat can continue without the earlier conversation.
Memory (`MEMORY.md`) holds the owner's standing rules; this file holds where the work stands.

## Hard rules (owner)
- **Never commit or push.** The owner commits everything. Leave changes in the working tree.
- **$0 hosting, no payment card anywhere.** Gemini free tier only. The key stays in `.env`: never exported, never printed.
- **Deadline: Thursday 3 Dec 2026, night.** The whole UI now exists (Wednesday night). Thursday is for the owner's feedback and fixes.
- **The AI assistant is the selling point.** The owner is interviewing at Motorq. The design takes inspiration from FuseAI but copies nothing. When scope must shrink, cut other pages before assistant work.
- **Rhythm:** finish one slice, then STOP and give a clear "SLICE X DONE" signal, with what to commit and a kickoff prompt for a new chat. Update this file at the end of every slice.
- **Own design:** the UI was built my own way first. The owner now gives changes.
- Run `graphify update .` once at the end of each slice, not per task.

## Production (live since 2026-12-01)
- **Services:**
  - frontend: https://f1-buddy.vercel.app;
  - API: https://f1-buddy.onrender.com (API, consumer and producer in one Render free container);
  - Supabase Postgres, Aiven Kafka, a cron-job.org keep-alive, and the Gemini relay on Vercel (`frontend/api/gemini.ts`, see `docs/deployment.md` §7a).
- Guide: `docs/deployment.md`. Race 11377 (2026 Azerbaijan GP) is fully loaded.
- Vercel and Render redeploy on every push to main.
- **The AI slice is deployed and verified** (2026-12-02): the relay works, a verified answer came back, and the AI context is cached per session (6.4 s → ms on Render).
- Checked 2026-12-02 19:30: production `/health` is ok, the producer is heartbeating (idle), and a COMPLETED detection run exists for 11377.
- **Checked 2026-12-03:** the remaining-pages slice is deployed (commit `e1ceb8d`; the Vercel bundle has the new pages); admin sign-in is configured (a wrong password gets 401, not 503); warm API responses all come back in under 1 s; the first `/pace` after a wake took 4.5 s.
- **Open: the keep-alive isn't holding Render awake.** The first `/health` took **45 s** (Render was asleep). A first-time visitor sees the "waking up" notice for that long. The owner should check the cron-job.org job (`GET /health` every 10 minutes, `docs/deployment.md` §8): is it enabled, and is its history green?

### Deploying feedback round 1
**Status:** committed and pushed (`9e1fc11` is on origin/main), so Render and Vercel redeployed. The smoke test below hasn't been confirmed yet.

1. **No migration, no new environment variables, and no answer-version bump.** `ANSWER_VERSION` stays "4" on purpose so the 13 saved example answers stay visible: they're served by version, and a bump would turn every example chip into a live Gemini call. The owner commits and pushes; Render and Vercel redeploy.
2. **Smoke test on Vercel** (never press Ask buttons in automated checks; asking by hand is fine):
   - Type half a question in the docked assistant panel, open the full-page assistant: the text is still there.
   - Engineer Overview → Data at a glance shows four tiles.
   - Anomalies: type a lap. The list updates once, about 0.4 s after you stop typing. Clear filters empties it.
   - Compare with two cars works as before.

## Done
- **Earlier work:**
  - Phases 0–7 (pipeline, analytics, anomalies, AI assistant backend);
  - Phase 8 slice 1 (the frame) and slice 2A (Fan Overview);
  - the AI assistant slice (Behind this answer, live SSE steps, follow-ups, full-page assistant, Ask about this, circuit and sector tools).
  - Plans: `docs/superpowers/plans/`. Ledgers, reviews and fix reports: `.superpowers/sdd/<plan>/` (git-ignored, local only).
- **Remaining-pages slice.** Plan: `docs/superpowers/plans/2026-12-02-phase8-remaining-pages.md`. Ledger, task reviews, final review and fix reports: `.superpowers/sdd/2026-12-02-phase8-remaining-pages/`.
  - **Header nav row:** Overview · Driver · Compare · Anomalies · Replay · Assistant · Admin. The links keep the query string (`components/layout/nav.ts`), and the row wraps on phones.
  - **Engineer Overview:**
    - engineer takeaways;
    - "Data at a glance" (clean laps, race periods, anomalies by severity, telemetry samples);
    - "Race pace" table (best and median clean lap, rank in field, gap to the quickest median, MAD consistency, clean laps, laps left out by reason, sortable);
    - running order and speed trace;
    - strongest anomalies (linking to their detail);
    - "Data trust" (pipeline health, rows persisted, failed messages, last detection, provenance).
  - **Driver page** (`/driver`, car = the header's first chosen driver):
    - summary (result, pace rank, best lap, stints);
    - lap-time chart (clean vs left-out laps, Safety Car shading; click a point to move the lap);
    - laps table with sector times and exclusion reasons;
    - stints with degradation per lap;
    - one-lap analysis (speed, throttle, brake and gear over distance, braking zones table, speed traps). The analysed lap is the dashboard's lap (the slider).
  - **Driver Comparison** (`/compare`, the header's two drivers):
    - modes: fastest clean, same lap, median clean;
    - laps compared with named deltas and a plain-words summary;
    - delta over the lap;
    - overlaid speed, throttle and brake;
    - where the time went;
    - corner by corner.
  - **Anomalies:**
    - a list (`/anomalies`) with URL filters (driver, lap, type, severity, order), pagination and run-status lines;
    - a detail page (`/anomalies/:id`) with observed against baseline, context, the speed segment against the baseline, and a link to the lap on the Driver page;
    - takeaway evidence for an anomaly now opens its detail.
  - **Replay / Telemetry** (`/replay`):
    - replay status (producer, run, checkpoint, persisted rows with duplicates, consumer lag, failed messages);
    - telemetry small multiples (speed, RPM, throttle, brake, gear). While a replay runs, they follow the replay clock (`until`).
  - **Admin** (`/admin`):
    - sign-in (token in memory and sessionStorage `f1.admin`, never localStorage; a 401 signs out with a notice);
    - replay control (start with session, mode, speed and drivers; pause, resume, stop) with a polled command log;
    - anomaly-detection button;
    - the replay status card.
  - **"Ask about this"** on every data card: 18 new card ids, plus `drivers`/`laps` overrides so Driver, Compare and anomaly asks carry the right cars and laps.
  - **Backend:**
    - `GET /api/sessions/{key}/pace` (pace table plus per-stint degradation), cached per process by `services/session_cache.py`. The cache is shared with the AI context: row-count fingerprint plus a 10-minute TTL.
    - `POST /api/admin/producer/commands` and `GET /api/admin/producer/commands/{id}` (through `producer_commands`; 503 `producer_offline` without a heartbeat in the last 30 s; 422 on bad args).
  - **Shared frontend pieces:** `StackedChart` (synced multi-panel chart with thinned turn labels and a table view), `labels.ts`, `direction.ts` (named directions), `DriverPicker`, `KpiTile`, `SeverityBadge`, `Cell`, and the `--field-line` token for form borders.
- **Verified 2026-12-02 (night):**
  - backend 584 and producer 91 tests pass; frontend 43 files and 321 tests pass, and lint, typecheck and build are clean;
  - the browser check on the local stack is green on every new page (0 console errors, 0 failed requests). Screenshots: `docs/screenshots/phase8-s3-{engineer,driver,driver-light,compare,compare-phone,anomalies,anomaly-detail,replay,admin}.png`;
  - `/pace` locally: 2.6 s cold, 0.23 s cached;
  - the final review (Opus) found 0 Critical and 6 Important issues, all fixed and re-reviewed: the pace cache, stretched empty cards, turn-label collisions, phone layout, copy, and field-border contrast.

- **Feedback round 1 (2026-12-03).** The owner had no change list yet, so this round fixed the deferred minors a first-time visitor could notice, assistant items first. Plan: `docs/superpowers/plans/2026-12-03-phase8-feedback-round-1.md`. Ledger, batch reviews, final review and fix reports: `.superpowers/sdd/2026-12-03-phase8-feedback-round-1/`.
  - **Assistant:**
    - follow-up history now goes inside `<earlier_conversation>`/`<turn>`/`<question>`/`<answer>` tags. Structure tags inside earlier turns are stripped repeatedly until none remain, so nested tricks can't close the block;
    - the sector benchmark says top speed comes from every lap;
    - "Behind this answer" formats nested and empty tool arguments;
    - one draft is shared by the docked panel and the full page. It has its own small context (`useAssistantDraft`), so typing doesn't re-render the app.
  - **Error states:**
    - one retry rule, `retryFor` in `components/ui/ErrorState.tsx`, at every ErrorState: "Try again" for a lost connection or a 5xx, none for a 4xx. This deliberately replaces "an ApiError gets no retry", because cold starts answer 502/503;
    - Data at a glance keeps the tiles whose sources loaded;
    - Compare shows the roster error instead of endless skeletons;
    - Replay control says why it can't check the producer.
  - **Anomaly filters:**
    - a driver from the link that isn't in the session stays visible;
    - the lap filter waits 400 ms after typing stops;
    - any other link change (Back/Forward, the header, page buttons, another filter, Clear filters) cancels a pending lap edit.
  - **Smaller:** pace rank ties break by best lap, then car number; the dead `useAllLaps` and `PipelineStatus` component are removed; the slow real-timer tests use fake timers (about 1–3 s each, now under 0.2 s).
  - **Verified:**
    - backend 588 and producer 91 tests pass;
    - frontend 43 files and 337 tests pass, and lint, typecheck and build are clean;
    - three Sonnet batch reviews and an Opus final review. The final review found 1 Critical (an answer-version bump would have hidden the saved examples) and 1 Important (the draft re-rendered the app per keystroke); both are fixed, and the re-review is clean;
    - no browser check this round: the changes are error states and test timing, and the visible flows are in the smoke test above.

- **Interview explainer (2026-12-03).** The owner had no change list and asked for the explainer only, so this slice changed no code.
  - File: `docs/interview-explainer.html` (renamed in the split below; a page body for the Artifact tool: no doctype, its own `<title>` and `<style>`, the app's colour tokens in light and dark).
  - Published privately: https://claude.ai/artifact/KgzEkWuZ5HCVDZy8AMPkGp. To update it, edit the file and publish the same `file_path`, or pass that URL as `url` from a new chat (read it first).
  - Contents: a 30-second pitch; a system diagram (data path, control plane through `producer_commands`, the Gemini relay, keep-alive); the pipeline with a commit-order diagram (DB commit, then offsets; why a crash gives no duplicates); analytics and anomalies (the 359 → 210 → 189 story, the hand check); the AI loop with a diagram (cache, context, model, parallel tools, grounding with one regeneration, model switch); $0 operations; six "what went wrong" stories; nine likely interview questions with answers; a numbers cheat sheet; honest limits.
  - Every number was checked against `docs/verification-notes.md`, `docs/deployment.md`, `docs/ai-eval/results.jsonl` and the source (`backend/app/ai/*.py`). One local render check in headless Chromium (desktop light, phone dark).
  - Not yet known: the interview date, and the cron-job.org keep-alive status (the owner hasn't checked it).

- **Explainer split (2026-12-03).** The owner's change list: rename the explainer and move the prep material out. No code changed.
  - `docs/interview-explainer.html` is now **`docs/architecture-explainer.html`**. `<title>` is "Architecture explainer" and the top label "Architecture explainer · F1 Buddy". The h1 "Inside F1 Buddy" was kept, because the owner named only the title, top label and file name. It's still published at https://claude.ai/artifact/KgzEkWuZ5HCVDZy8AMPkGp (version 2), which is shared as "Anyone with the link".
  - The 30-second pitch and "Likely questions" moved word for word into **`docs/interview-prep.html`**, a new **private** artifact: https://claude.ai/artifact/NmpHdbGjGPPk2umSsdZBae. It uses the same tokens, links to the explainer, and its footer points at the explainer's stories, numbers and limits.
  - To make the explainer read as an architecture page, two interview-flavoured eyebrows became neutral: "Good interview material" → "Lessons", and "Say these before they do" → "Known limits". The now-unused pitch and Q&A CSS was removed from the explainer.
  - To update either page from a new chat: read the artifact URL first, edit the file, then publish with that `url`.

- **Live demo redesign, Part A: the frame (2026-12-03).** Spec: `docs/superpowers/specs/2026-12-03-live-demo-redesign-design.md`. Plan: `docs/superpowers/plans/2026-12-03-live-demo-redesign.md` (Parts A–D, one chat each). Ledger with every ruling: `.superpowers/sdd/2026-12-03-live-demo-redesign/progress.md`. Frontend only; no backend change, no new dependency.
  - **Sidebar** (`components/layout/Sidebar.tsx`, `Logo.tsx`, `icons.tsx`, `nav.ts`):
    - our own logo (an accent tile with a speed trace and a live dot, also the favicon) and "F1 Buddy";
    - page links with icons, Admin at the bottom; 232 px from xl, a 72 px icon rail at lg, and a drawer below lg (menu button, Escape, backdrop, focus back to the button);
    - the page title and subtitle come from `pageMeta()` in `nav.ts`. The tab title is "F1 Buddy".
  - **Top bar** (`Header.tsx`): page title, subtitle and the **status chip** (`StatusChip.tsx`: "Live replay · Baku 2026 · Lap N/T", "Replay paused", "Historical replay", "Race finished" at the last lap). The chip replaces the HISTORICAL REPLAY badge in the race strip. The session select and the driver menu with chips are gone (the `session` and `drivers` URL parameters still work).
  - **Stream strip** (`components/stream/StreamStrip.tsx`, `utils/streamRates.ts`): Producer, Kafka, Processed and Analysis tiles from `/api/replay/status`, the dashboard lap and the latest detection run. Rates come from two polls; a counter reset restarts the history, so idle and reset show "—". Hidden on Admin and the full-page assistant.
  - **Race clock** (`utils/raceClock.ts`, `hooks/useRaceClock.ts`): a large `MM:SS` in the race strip. It ticks by the replay speed while following a run, resyncs at each poll (holds for up to 2 s of drift, otherwise snaps), freezes when paused or scrubbing, and stops at the last lap.
  - **Assistant column:** from xl it is the full-height right column with its own scroll and the composer pinned. The Gemini free-tier notice is gone.
  - **Bento grid:** `Cell span="s|m|l|full"`. The spans follow the middle column's own width (container queries): thirds and two-thirds need about 1024 px of card room. At 1440 px with the sidebar and the assistant they become halves and full rows, because thirds broke the Result podium and Highlights at about 245 px.
  - **Driver choice:** the Driver page has a driver card at the top (`DriverCardSelect`, reused by Compare in Part D). The overviews show "Highlighted: VER, RUS" with a Clear button. No copy says "header" any more.
  - **Bento tiers:** `Cell` takes `narrow` for the 42–64rem tier (s 5, m 6, l 7, full 12), and each page sets it so every row adds up to 12 at a 1440 px laptop. The race clock has its own component inside RaceStrip, so its once-a-second tick doesn't re-render the frame.
  - **Verified:**
    - frontend 49 files and 383 tests pass; lint, typecheck and build are clean;
    - a browser check on the local stack (Edge via Playwright: 1440 light, dark, engineer and driver; 900; 390 with the drawer open) had 0 console errors. Ask buttons were never pressed;
    - a fresh Opus final review found 1 Critical and 4 Important issues, and 4 of its minors were raised to Important. All are fixed, each with a test that failed first:
      - the race clock counted up before lights-out, ran past the flag, and stepped backwards at 4×. It now runs on wall time from each server value: it holds within 2 real seconds, stops 4 s past a stalled feed, freezes on pause, and caps at the `/state?lap=T` time, which is fetched only during a run;
      - holes in the 1440 bento rows;
      - drawer focus (a Safari fallback to the menu button);
      - stale Kafka lag shown while the consumer is down;
      - "Lap 0/51" in the chip before lights-out;
      - the team colour below 3:1 on the tinted driver card;
      - a Replay page with no way to pick a driver.
    - The deferred minors are in the ledger ("Final: minor (deferred)").

- **Live demo redesign, Part B: Live mode backend (2026-12-03).** Backend only; no migration, no new dependency. "Live" is a cut of the stored race at lap N; the server enforces it.
  - **`app/analytics/cutoff.py`:** `cut_session(ctx, N)` keeps laps and pits ≤ N, stints that started by N (one still running is left open, `lap_end` None), and race control and weather up to `lap_end_time(ctx, N)`, the moment the *leader* finished lap N (the plan said "latest car"; a lapped car finishes lap 29 while the leader is on lap 31, which leaked the Safety Car). At or past the last lap it returns the context itself.
  - **`up_to_lap`** (1–200) on `GET /api/sessions/{key}/pace`, `/sectors`, `/api/analytics/driver-comparison` and `/api/anomalies`. With it: laps ≤ N only, no official results (drivers follow the running order at N), comparison laps ≤ N (a lap after N → 422 "Lap X hasn't been run yet."), anomalies `lap_number ≤ N`. The cut pace table is cached apart from the full one (`session_cache` has a `variant`) and is built from the assistant's cached race context, so a new lap doesn't rerun the telemetry query. Without the parameter every response is as before.
  - **Assistant:** `POST /api/ai/query` (and `/query/stream`) take `cutoff_lap`. Past the last lap → 422; at the last lap it is the full race. The context is cut (`cut_ai_context`: laps classified again with what was known at N, periods that had started, a running one still open, no podium, `lap_count` still 51) and cached per lap. The prompt says "This is lap N of 51 and the race is still running … Start the answer with 'As of lap N of 51'." Tools get `ToolEnv.cutoff_lap`: `get_race_result` refuses ("published at the chequered flag"), and any lap after N is refused with "Lap X hasn't been run yet; the race is at lap N of 51." (running order, lap analysis, channel tools, comparisons, anomalies, circuit profile). Everything else reads the cut context. The answer cache key adds `[upto N]`, and square brackets in a question become parentheses so a question can't spell out another key.
  - **Earlier turns:** each history turn may carry the `cutoff_lap` it was answered at. In live mode only turns at that lap or earlier reach the model; a full-race turn ("Russell won") or a later lap's turn is dropped. **Part C must send `cutoff_lap` on each history turn** (omitted means full race, so in live mode it would be dropped).
  - **Verified:** backend 662 and producer 91 tests pass (`python scripts/dev.py test`). A test runs every registered tool on a context cut at lap 29 and checks no lap after 29 appears anywhere in its result. A fresh Opus review found 0 Critical, 2 Important and 8 Minor issues; 4 minors were raised to Important because the live assistant would say something false or from the future. All 6 are fixed, each with a test that failed first: earlier answers carrying later laps; live pace reclassifying every lap; an open Safety Car read as "ended at N"; a running stint shown as "32-32"; a crafted question colliding with a live cache key; and a period started after the leader's lap end being kept. The rulings and the deferred minors are in the ledger.

- **Live demo redesign, Part C: Live mode frontend (2026-12-03).** Frontend only; no new dependency.
  - **`state/view.ts`:** `useView()` gives `view` (`live` default, `full`; URL `view`), `cutoff` (the lap on screen while it is below the last lap) and `pending` (live and the lap isn't known yet: no fetches, final-only cards locked). `settledRace()` ignores a bridged (keepPreviousData) answer. `useViewAutoSwitch()` turns the view to Full race once per run (ids kept in sessionStorage) when a run seen under way completes or the followed lap reaches the last. `useLiveRun()` returns the slider's cap (the furthest lap followed in this run) and pins `?lap=` when a run stops early. `useCut()` is what cards read.
  - **`state/cut.ts`:** client-side cuts for what the server sends whole (race progress, story, periods, laps, teammate pairs from the running order). `components/ui/LockedCard.tsx` ("Revealed at the chequered flag" + "Show full race").
  - **Top bar / assistant:** a Live / Full race switch; the assistant header says "Knows: up to lap N" or "Knows: full race". Questions carry `cutoff_lap` (and each history turn its own); saved answers are hidden in Live and the panel hides answers given with more of the race than Live knows.
  - **Cards:** Result, Key takeaways, Highlights and a later anomaly are locked; position, gap, tyre and story are cut to N; pace, sectors, anomalies, Compare use `up_to_lap`; driver summary reads "P5 at lap N"; Data at a glance, the stream strip's Analysis tile and the slider's Safety Car bands stop at N.
  - **Verified:** frontend 437 tests, lint, typecheck and build pass; browser check on the local stack at lap 9 (0 console errors). A fresh Opus review found 1 Critical (the view flipped to Full race when a run started at the last lap) and 5 Important (plus 1 re-graded); all 7 are fixed, each with a test that failed first. The deferred minors are in the ledger.

- **Live demo redesign, Part D: Compare redesign (2026-12-03).** Frontend only; no new dependency.
  - **Page order (spec §7.6):** `VsCards` (two `DriverCardSelect`s, round VS badge, neither side offers the other's car; picking writes `drivers`), a full-width `CompareButton` (disabled with its reason; scrolls to `#compare-results`), `RivalriesList`, then inside `#compare-results`: `HeadToHeadCard`, `RaceNumbersCard`, and the five existing cards. A shared link with two cars opens the results directly; `drivers=63,63` reads "Pick two different drivers".
  - **`utils/rivalries.ts`:** fight for the win, the three closest neighbour gaps, team-mate pairs, then the remaining gaps; each pair once, six rows; team-mate wording wins when a neighbour pair are team-mates. Live reasons say "at lap N" (from the running order).
  - **`utils/raceNumbers.ts`:** `raceNumbers()` (Finish / "Position at lap N", Places gained, Points (full race only), Best and Median clean lap, Consistency, Pit stops, Laps led; a row is omitted when neither car has it; a DNF shows "DNF", Live "Out") and `headToHead()` (headline, "P1 – P2", gap sentence, "retired on lap N"). Both read through `components/compare/useCompareData.ts` (result in Full race only; pace with `up_to_lap`; progress cut with `cutProgress`).
  - **Removed:** `DriverPicker` and its tests (only the roster-failure fallback used it; now a Card with the error).
  - **Verified:** frontend 463 tests, lint, typecheck and build pass; Edge headless screenshots of Compare at 1440 px, light and dark, look right; a fresh Opus review found 0 Critical and 3 Important (rivalries showing the finishing order while the clock is unknown, two retired cars showing no head-to-head, an enabled button while the roster loads), all fixed test-first; 11 minors deferred (see below). **Not judged:** 390 px (headless Edge's minimum window width crops it): look at it by hand.

## Next: Thursday feedback, then interview prep
**Before anything else:** commit and push Part D (the owner). The redesign plan (`docs/superpowers/plans/2026-12-03-live-demo-redesign.md`) is finished; run `/code-review` on the whole change if time allows.

**Still-open minors:**
- **Compare (Part D review):** the Pit stops bar is drawn inverted and a zero value gives a sliver; a missing value still draws a 4% bar; a Live head-to-head gap could read negative if the progress and the running order disagree; DSQ/DNS read "retired"; "after starting N places behind" is the place after lap 1, not the grid; the disabled button's reason isn't linked with `aria-describedby`; the numbers rows don't name the driver for screen readers; the head-to-head score is all in car A's colour; `useCompareData` should take `sessionKey` from `useCut()`; a stale comment in `ComparePage.tsx`; an empty roster loses the "No drivers stored" empty state.
- **Tests:** `TakeawaysCard.test.tsx` used to flake about once in 3–5 full runs. Part A raised Testing Library's async timeout to 3 s in `tests/setup.ts`: the first `findBy` of a file was timing out at 1 s under the full parallel run. Watch whether the flake is gone.
- **Smaller behaviour:** the session-cache fingerprint ignores stint and telemetry rows (the 10-minute TTL covers them).
- **Carried from earlier slices:**
  - cache finished-session Overview responses (warm responses are already under 1 s, so this is low value);
  - story copy for other races (only 11377 is loaded).
- **From this round's reviews** (can wait; see the ledger):
  - timer advances in tests land exactly on the poll and expiry intervals;
  - a redundant `afterEach` in `AnomaliesPage.test.tsx`;
  - `formatArguments` formats a non-plain object (a Date) as "" (tool arguments are JSON).

**Deferred until after feedback:**
- the track strip;
- zone-by-zone teammate gaps;
- purge and run history in Admin;
- a deep accessibility and tablet pass;
- persona-specific wording on the non-Overview pages (today only the Overview differs by persona);
- the primary-model golden eval (when Gemini isn't overloaded).

**Phase 9 items:** the keep-alive (above); Render peak memory (the owner checks the Metrics tab now that /pace and the AI context are cached in-process); the cold `/pace` time on Render.

**Interview:** the Architecture explainer (shareable) and the private Interview prep page are both published (above). **The interview is on 11 or 12 Dec 2026** (the owner, 2026-12-02). That leaves about 8 days after the Thursday deadline for polish and prep. Ask whether the owner wants more changes to either page (for example more questions, or more depth on a part they expect questions about).

**Keep-alive:** still not checked by the owner (as of the explainer split).

## How to run things
- **Local stack:** `python scripts/dev.py up` (it applies migrations, rebuilds the API image, and is needed after backend changes).
- **Backend tests:** `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths>`. Full run: `python scripts/dev.py test`. Docker Desktop has stopped mid-session before; restart it if `docker info` fails.
- **Frontend** (use the upper-case path!): `cd C:\dev\F1-BUDDY\frontend; npm run lint; npm run typecheck; npm test; npm run build`.
- **Browser check:** `scripts/browser_check.py`.
  - CORS allows only `localhost:5173`. Start Vite with `VITE_API_BASE_URL=http://localhost:8000`, then run with `BASE_URL=http://localhost:5173` and `CHROMIUM_ARGS='--host-resolver-rules="MAP localhost host.docker.internal"'`. See `.superpowers/sdd/2026-12-02-phase8-remaining-pages/task-11-report.md`.
  - Never type free questions or press Ask buttons in the browser check (Gemini quota). Never type the admin password there.
- **AI:**
  - `python scripts/dev.py ai-eval --model <m> --questions 14,21-25`;
  - `python scripts/dev.py ai-examples --session 11377 --persona fan|engineer [--cloud]`. These use quota, and the key comes from `.env`.
- **Anomaly detection locally:** `python scripts/dev.py anomalies --session 11377` (no Gemini).
- **Review-diff snapshots without committing:** `.superpowers/sdd/<plan>/snap.sh` (a temp index plus `git commit-tree`), and `pkg.sh` for path-limited review diffs. Only snapshot when no implementer is mid-build, or path-limit the diff.
