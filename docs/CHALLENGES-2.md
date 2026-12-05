# Challenges 2: interview guide

Every real problem met while building the F1 telemetry platform, written so you can explain it in an interview and answer the follow-up questions. The numbers come from `docs/verification-notes.md`. The shorter list is in `docs/CHALLENGES.md`.

**How to tell any of these stories:** what went wrong (with a number), how you found it, what you changed, and how you checked that the fix worked. Interviewers trust the last part most.

## Best stories to lead with

| Story | Why it works in an interview |
|---|---|
| Who won the race? | You measured two methods against the official result before choosing |
| RPM "anomalies" that were really braking | Real data broke a method; you checked 155 findings by hand and fixed the cause |
| The AI got every number right but reversed who was faster | A failure that number checks can't catch, fixed in the tool design |
| Red flags don't end at TRACK CLEAR | A racing rule found in real race messages, not guessed |
| The backfill that died halfway | Proof the pipeline is crash-safe: it resumed and dropped every duplicate |

---

## 1. The headline story: who won the race?

**Problem.** The pipeline stored every lap but not the official finishing order. To answer "who won?", the app had to work it out from lap timing.

**What we measured.** Two ways of working it out, compared with OpenF1's official result (Russell won by 0.196 s):

| Method | Winner | Gap | What went wrong |
|---|---|---|---|
| Who crossed the line first (lap timestamps) | Verstappen ❌ | 0.003 s | Timestamps are off by up to about ±0.3 s, more than the 0.196 s winning gap |
| Add up each driver's lap times | Russell ✅ | 0.316 s | Misses penalties: Bortoleto 13th instead of 15th, so Piastri and others move too |
| Official result (`session_result`) | Russell ✅ | 0.196 s | Includes penalties, retirements and points |

**Fix: use both.**
- **Official result** for the final order, gaps and points. It's one record per driver, ingested like the other reference data: producer → Kafka → consumer table → API.
- **Summed lap times** for the order at each lap, which the official result doesn't have. The page labels it "order on track, from lap times; penalties appear in the final classification".

**Checked.** A backfill fetched the results with the reference data: 22 rows inserted, 1,409 duplicates dropped, no consumer failures.

**If they push back:**
- *"You had all the lap times. Why not calculate it yourself?"* I did, two ways, and compared both with the official result. One picked the wrong winner, the other missed a penalty. A results page that's wrong about the winner is worse than none.
- *"Isn't using the official result the easy way out?"* The official result is a decision, not a measurement. Penalties, disqualifications and who counts as classified are decided by the stewards, and no timing data contains them. Bottas retired with 2 laps to go but is officially 16th, because he covered enough of the race distance. My rule: take facts from their official source, and calculate only what has no source.
- *"Then why keep the calculated order?"* The official result only gives the final order. "Who was P3 on lap 30?" isn't in it, so that comes from lap times, labelled as such.
- *"OpenF1 has a `position` endpoint. Why not use that?"* The MVP doesn't ingest `position` or `intervals` because no feature needed them, and summed lap times use data already in the pipeline. I haven't compared the two yet, and I would before using the lap-by-lap order for more than a chart.
- *"Did this make the pipeline more complex?"* One more event type on the existing reference topic, through the same idempotent path. 22 rows per race.
- *"Why is the summed gap 0.316 s and not 0.196 s?"* I didn't dig into it, because the app shows the official gap. (Say this instead of guessing.)

---

## 2. Data source (OpenF1)

**The race in the plan didn't exist.** The plan named the 2026 Bahrain GP, but OpenF1 marks that weekend as cancelled, and Saudi Arabia 2026 as well.
- *Fix:* picked the 2026 Azerbaijan GP (session 11377) after checking it against the selection rules: dry, with Safety Car periods, and complete car data.

**OpenF1 locks free users out during live sessions, even for old races.** During the 2026 Qatar GP every request returned HTTP 401.
- *Fix:* the producer treats 401/403 as "source temporarily unavailable". It pauses the replay with that reason, and `resume` retries. Demos and backfills shouldn't be scheduled during F1 sessions.

**Asking for one session returns data from the day before.** `car_data?session_key=11377` starts the previous day. Only 24,261 of 36,107 rows per driver fall inside the session.
- *Fix:* the producer always fetches inside the session's own start and end times.

**Telemetry contains fake values.** Brake and throttle read 104 about 11 % of the time: for retired cars, before and after the session, and in short bursts while cars were running. The gear sometimes read 11–72 (Miami 2024).
- *Fix:* store the raw values, count them, and treat them as missing in analytics and charts, so a chart never shows "104 % throttle". A lap with a burst of them fails the telemetry-complete check (10 of 976 laps at Baku).
- *If asked "why not delete them on the way in?"* Keeping the raw data means the cleaning rule can change later without fetching everything again, and the rule lives in one place.

**Race-control wording changed in 2026.** "VIRTUAL SAFETY CAR DEPLOYED" became "VSC DEPLOYED". Code matching the old text would silently find no VSC periods in 2026.
- *Fix:* one table of verified texts per season, tested against real messages from the fixtures.

**A VSC can end without an "ending" message.** Across 2026 there are 57 "VSC DEPLOYED" messages but only 47 "VSC ENDING".
- *Fix:* a following Safety Car or red flag closes or converts the open VSC period.

**Red flags don't end at TRACK CLEAR.** For Safety Cars, TRACK CLEAR lines up with the restart. In the 2024 Japanese GP red flag it came 10 minutes before the restart, while the cars were still in the pit lane. Using the Safety Car rule would have counted stoppage laps as racing.
- *Fix:* a red-flag period ends at the next "SESSION STARTED" message. Tested on that race's real messages.

**The same message came back with different characters.** Two fetches 13 minutes apart returned one race-control message with an en dash in one and "�" in the other. A content-hash ID would have stored it twice.
- *Fix:* race-control event IDs hash the key fields plus the message reduced to plain ASCII.

**Not every pit row is a pit stop.** Under the second Safety Car, race control sent the whole field through the pit lane: 15 pit rows with no stop. And 4 real stops had no stop duration.
- *Fix:* an `is_stop` flag, set when there is a stop duration or the car data shows the car standing still.

**Lap start times jitter.** Lap start timestamps are off by up to about ±0.3 s compared with the lap times (over 954 laps: 1st percentile −0.312 s, 99th +0.319 s). At 330 km/h that is about 28 m.
- *Impact:* positions near the start of a lap are uncertain by that much. This is also what broke the "who crossed the line first" method in section 1.
- *Fix:* each driver is compared with their own laps, so the jitter widens their normal spread instead of creating false anomalies.

**Corners too close together for turn numbers.** Braking zones were matched to corners from the circuit data that OpenF1 links to, and 540 of 540 matched within 50 m. But in the castle section, Turns 8–12 are only 30–60 m apart.
- *Fix:* when the two nearest corners are both in range and almost equally close, the label names both ("Turn 11/12"). The circuit file's licence is unknown, so it is loaded locally and never committed, and every labelled result names its source.

**No DRS in 2026.** DRS is empty in every 2026 sample, because the 2026 rules removed it.
- *Fix:* the replay page says "DRS not used in 2026" instead of showing an empty chart.

---

## 3. Pipeline and deployment

**The publish-rate limiter could hang forever.** Its wait loop re-checked the clock after sleeping. When the remaining wait was smaller than the clock could measure (5.6e-14 s against a reading of 1000.0), the clock never moved and the tests hung.
- *Fix:* rewrote it as a debt-based token bucket. It sleeps once and credits the time on the next call, with no loop. The test that hung now passes.

**The backfill died halfway.** Docker Desktop stopped during the full-race backfill.
- *What happened:* it resumed from its 12:15 checkpoint under the same replay ID. Windows that were sent twice were dropped as duplicates by event ID. Final count: 533,742 telemetry rows for 22 cars.
- *Interview point:* this was the crash-safety design (checkpoints saved only after Kafka confirms delivery, plus idempotent writes) working on a real failure, not just in tests.

**Would it fit on Render's free tier?** The real image ran with 512 MB of memory and 0.1 CPU (Render's free limits), replaying the full 22-car grid at 1× and 3×.
- *Result:* memory peaked at 152 MiB, half the estimate. CPU was about 3× the estimate: 70 % median and 88 % p90 of the allowance at 3×. All 199,212 events were stored, and the consumer caught up within 1 s.
- *What it means:* CPU, not memory, is the limit. The planning estimate had left out validation and database writes. The replay status page shows consumer lag, so falling behind is visible.

**Frontend tests failed on Windows before running.** Every Vitest file failed with "failed to find the current suite". Two first guesses were wrong. The cause was the drive letter: started from `c:\dev\…` (lower case), Vitest loaded two copies of its runner, as `c:/…` and `C:/…`.
- *Fix:* run the frontend tools from `C:\…`. Linux CI isn't affected. The frontend README notes it.

**An unmigrated database would break the AI on its first question.** The local database was behind on migrations, and the model chooser reads a column added in migration 0005.
- *Fix:* every deployment runs the migration step (Phase 9 checklist).

---

## 4. Anomaly detection

**RPM "anomalies" that were really braking.** The first full-race run found 359 anomalies, 155 of them "RPM too low for the gear". Checked by hand, 149 of the 155 were under braking: OpenF1's gear reading stays at 8 for about 2 s while the car slows from 300 to 140 km/h. In one more case the brake read 0 through a 3 g stop.
- *Fix:* ignore samples where the brake is on or the car slows faster than 60 km/h per second. That threshold comes from the race itself: only 0.08 % of coasting samples exceed it. The synthetic test race now reproduces the gear lag, so the bug can't come back unnoticed. 5 RPM findings remain, all genuine lift-and-coasts in top gear.

**One lift scored as a "high" anomaly.** For a driver who never lifts outside braking zones, the spread (MAD) is 0, and the fallback formula gave z = 33.5 for a single lift.
- *Fix:* the scale for counts is floored at one event (the smallest step a count can take), just as speeds are floored at 1 km/h. A lap now needs at least 4 more lifts than usual.

**Anomalies piled up on special laps.** The restart after the Safety Car, each driver's final lap, and lap 2 held 88 of 210 findings. They were real deviations, but each had an obvious race reason.
- *Fix:* each anomaly names its lap's race situation in its explanation ("It was the first lap after the Safety Car (laps 36-38)."). The count went 359 → 210 → 189 as the rules improved.

**If asked "how do you know the anomalies are real?"** A separate script recomputed a sample of anomalies from raw telemetry, without using the detector code. Of 9 checked, 7 were correct and 2 were artefacts, which were then fixed (the braking RPM case and the over-scored lift). Example: Piastri, lap 40, lap time z = +16.6. His speed fell to 34 km/h at Turn 1, against 171–195 km/h on his other laps: a real moment.

---

## 5. AI assistant

**The main AI model was overloaded.** `gemini-3.8-flash` returned 503 "high demand" errors and timed out for a whole testing session.
- *Fix:* an overloaded or timed-out model hands that question to the fallback (`gemini-3.5-flash-lite`), with at most one switch. Each call times out after 30 s (real answers take 1–10 s). An overloaded model is then skipped for 5 minutes, so later questions don't each wait out the timeout.
- *Checked live:* the first question took 37.7 s (30 s timeout, then the fallback answered). The next one went straight to the fallback and took 4.5 s.

**The free tier has daily limits.**
- *Fix:* daily request caps per model, automatic fallback, and an answer cache. A repeated question came back in 137 ms without using any quota.

**Every number right, direction wrong.** Asked "who was quicker into Turn 1 on lap 28?", the model gave correct evidence ("Verstappen lost 0.192 s to Russell"), then a summary sentence that said the opposite.
- *Why the grounding check didn't catch it:* every number matched the data; only the direction was wrong.
- *Cause:* the tools returned signed gaps with a convention ("positive = A slower"), and the model misread it.
- *Fix:* the tools now name the driver: `lap_gap: {faster: RUS, by_s: 0.365}`, `brakes_later`, `higher_minimum_speed`. The same question now gets a consistent answer.
- *Interview point:* design tool outputs so the model can't misread them, instead of hoping the prompt fixes it.

**The wrong answer had been cached.** It passed the grounding check, so the cache kept it.
- *Fix:* cached answers carry an `answer_version`, and only the current version is served. The version goes up whenever the prompt or a tool's output format changes.

**The eval failed an answer that was correct.** Flash-Lite scored 12 of 13. On question 2 it gave both lap times (107.005 s and 107.370 s) but not the 0.365 s gap the check required, because it follows the "copy numbers, don't compute" rule strictly.
- *Why the score stays 12/13:* the checks were frozen before the first run and are the same for every model. Changing them after seeing the results would be moving the goalposts.

---

## 6. Still open (mention these before they ask)

- **Client IP behind Render's proxy.** The login limit (5 attempts a minute per IP) and the AI caps use the client's IP. Behind Render's proxy, every request may seem to come from the proxy, which turns them into one shared limit: safe, but strict. Trusting `X-Forwarded-For` blindly would let clients fake their IP. To check before deployment: which header Render sets.
- **Free-tier limits** for Aiven, Render and Supabase, and the Gemini limits on the AI Studio page, are to be re-checked before deployment.
- **The lap-by-lap order** hasn't been compared with OpenF1's `position` data (see section 1).
