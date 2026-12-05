# Verification notes

What was checked against real sources before building on it, when, and what it means for the code. Spec rule §0.3 requires this file. Phase 0 entries were checked on **2026-11-29** unless a row says otherwise.

How the checks were made: OpenF1 was queried directly, always under its free limits (at most 2 requests/s and 25 requests/min). Whole-race `car_data` was downloaded for every driver of three races and analysed with throwaway scripts kept outside the repo. The fixture recorder (`scripts/record_fixtures.py`) was then run and its output compared row by row with the full download.

---

## 1. MVP session: 2026 Azerbaijan Grand Prix, race

| Item | Value |
|---|---|
| `session_key` | **11377** |
| `meeting_key` | 1295 (`circuit_key` 144, Baku City Circuit, street circuit) |
| Session window (UTC) | 2026-09-26 11:00:00 to 13:00:00 |
| Lap 1 start / chequered flag | 11:03:50.711 / 12:41:52 |
| Laps | 51 |
| Drivers | 22 (11 teams, including Audi and Cadillac) |
| Weather | Dry: rainfall 0 in all 168 weather rows |
| Race periods | **Safety Car 1:** deployed 11:58:05 (lap 31), "SAFETY CAR IN THIS LAP" 12:09:15 (lap 35), track clear 12:11:14. **Safety Car 2:** deployed 12:12:40 (lap 36), "ALL CARS THROUGH THE PIT LANE" 12:12:43, "SAFETY CAR IN THIS LAP" 12:17:06 (lap 38), track clear 12:18:53. No VSC, no red flag |
| Top three by lap-51 finish time | VER (#3), RUS (#63), HAD (#6). This comes from `laps`, not an official classification |
| Drivers with fewer than 51 laps | STR 8, ALO 21, ALB 30, NOR 36, GAS 36, COL 37, BOT 50 (stopped during lap 50) |

**Why this session.** The user first asked for Bahrain 2026, but OpenF1 marks that whole weekend `is_cancelled: true` (race `session_key` 11261; Saudi Arabia 2026 is cancelled too). The user then chose "Azerbaijan race" without a year, and 2026 was taken because the original request was for the 2026 season. It meets the spec's selection rules (dry, at least one Safety Car, complete car data for every running car), except that the spec said "2024 or 2025" (§1). That is a user-directed change and is listed in §6.

**Other sessions examined.** All 48 races of 2024 and 2025 were screened: 14 were dry with a Safety Car or VSC. 2024 Miami (9507) was analysed in full as a comparison, and its numbers appear below where they differ. Bahrain 2025 (10014) and Baku 2025 (9904) were downloaded as fallbacks but not analysed.

---

## 2. External facts re-checked

| Service | What the spec said | What was found (2026-11-29) | Source | Consequence |
|---|---|---|---|---|
| OpenF1 access | Free historical data from 2023, no auth, 3 req/s and 30 req/min | Confirmed | openf1.org home page and /docs | No change |
| OpenF1 live data | "Third-party reports say unauthenticated requests may be rejected while a live session is running" | Now official: data counts as **live from 30 min before a session until 30 min after it**, and live data needs the paid sponsor tier (€9.90/month). **Observed 2026-11-29 17:49 UTC, during the Qatar GP:** every unauthenticated request, past sessions included, returned **HTTP 401** `{"detail":"Live F1 session in progress. Global API access (including past sessions) is restricted to authenticated users until the session ends. …"}`. Access came back at **18:30:16 UTC**, 30 minutes after the race's scheduled end (18:00), as the FAQ says | openf1.org FAQ; direct requests | The producer's 401/403 pause-and-retry (§5) is essential, not a corner case. Don't schedule demos or backfills during F1 sessions |
| OpenF1 terms | Personal, educational, non-commercial; unofficial | Confirmed. Credit "not required, appreciated". The site footer says "Licensed under CC BY-NC-SA 4.0" | openf1.org | Credit OpenF1 in the README and the fixtures folder; keep the project non-commercial |
| OpenF1 `pit` | Table used `pit_duration` | `pit_duration` is **deprecated and will be removed at the end of the 2026 season**; use `lane_duration`. `stop_duration` exists from the 2024 US GP onwards and can be null | /docs, Pit | Change `pit_stops` columns (§6) |
| OpenF1 `drivers` | n/a | `country_code` is deprecated (null for all 22 drivers in 2026) | /docs, Drivers | Don't use it |
| OpenF1 endpoints | 8 endpoints used | 18 exist; `session_result` (official classification, DNF flags) and `starting_grid` could replace guesses made from `laps` | /docs | `session_result` added in Phase 8 (§12) |
| Gemini free models | `gemini-3.8-flash` default, `gemini-4-hydrogen` free | Both still free; also `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`. Gemini 4 Carbon, Argon and Neon and 3.1 Pro are paid only | Google AI Studio docs plus dated third-party readings | No change to models |
| Gemini free limits | Not published; "check AI Studio" | Google still doesn't publish them. Readings from AI Studio in Oct–Nov 2026, plus one measured 429 error: **flash-class models (3.8 Flash, 3.6 Flash, 4 Hydrogen) 5 requests/min, 250k input tokens/min, 20 requests/day each**; Flash-Lite 10–15 requests/min and 500/day. Per project, reset at midnight Pacific | scriptbyai.com (2026-11-18), imisofts.com (2026-10-21), fyve.co.jp measured 429 (2026-11-13), ai.google.dev rate-limits page | At 2–3 calls per question that is about 7–10 new questions a day on the default model. §11.8's cap rule needs changing (§6). Confirm on the user's own AI Studio page in Phase 7 |
| Groq (alternative considered) | Not in spec | Free, no card, doesn't train on API data; but only 8k tokens/min and 200k tokens/day on its free models, and `gpt-oss-120b` can't make parallel tool calls | console.groq.com docs | Rejected; Gemini stays (user decision 2026-11-29) |
| Python libraries | confluent-kafka on librdkafka ≥ 2.6.1 | Latest releases: confluent-kafka 2.16.2, google-genai 3.6.1 (needs Python ≥ 3.11), psycopg 3.3.9, fastapi 0.165.0 | PyPI JSON API | Phase 1: print `confluent_kafka.libversion()` in the image to confirm the bundled librdkafka |
| Aiven, Render, Supabase | §2 table | Checked during planning on 2026-11-29; **not re-fetched in Phase 0** | Planning session | Re-check before Phase 9 |

---

## 3. OpenF1 data on the MVP session: what the code must handle

### 3.1 Fields per endpoint

| Endpoint | Rows | Fields | Nulls seen |
|---|---|---|---|
| `sessions` | 1 | circuit_key, circuit_short_name, country_code, country_key, country_name, date_end, date_start, gmt_offset, is_cancelled, location, meeting_key, session_key, session_name, session_type, year | none |
| `drivers` | 22 | broadcast_name, country_code, driver_number, first_name, full_name, headshot_url, last_name, meeting_key, name_acronym, session_key, team_colour, team_name | country_code (all 22) |
| `laps` | 983 | date_start, driver_number, duration_sector_1/2/3, i1_speed, i2_speed, is_pit_out_lap, lap_duration, lap_number, meeting_key, segments_sector_1/2/3, session_key, st_speed | i1_speed 69; lap_duration, sector durations and st_speed 6–7 (the last lap of each car that stopped) |
| `stints` | 58 | compound, driver_number, lap_end, lap_start, meeting_key, session_key, stint_number, tyre_age_at_start | none |
| `pit` | 36 | date, driver_number, lane_duration, lap_number, meeting_key, pit_duration, session_key, stop_duration | stop_duration 19 |
| `race_control` | 141 | category, date, driver_number, flag, lap_number, meeting_key, message, qualifying_phase, scope, sector, session_key | driver_number 135, flag 56, scope 56, sector 66, qualifying_phase 141 |
| `weather` | 168 | air_temperature, date, humidity, meeting_key, pressure, rainfall, session_key, track_temperature, wind_direction, wind_speed | none |
| `car_data` | 36,107 per driver | brake, date, driver_number, drs, meeting_key, n_gear, rpm, session_key, speed, throttle | **drs: every row (2026)** |

### 3.2 `car_data` sampling

- **All cars share the same timestamps.** All 36,107 timestamps are identical across the 22 drivers (Miami 2024: 33,995 across 20). The feed samples every car at once.
- **Intervals** come in 0.04 s steps, about 98 % of them between 0.16 and 0.44 s (shares: 0.16 s 17.5 %, 0.20 s 18.6 %, 0.24 s 17.6 %, 0.28 s 15.2 %, 0.32 s 11.6 %, 0.36 s 8.4 %, 0.40 s 5.7 %, 0.44 s 3.3 %). The median is 0.24 s. Every lap has at least 3.55 samples/s, median 3.72 (Miami: at least 3.55, median 3.78).
- **Largest gap while racing:** 1.40 s (Miami: 1.96 s). No gap reaches 2 s in either race. At 300 km/h a 1.4 s gap is about 115 m with no data, so the 20–25 m resolution in §9.4 is typical, not guaranteed.
- **No exact duplicates and no repeated timestamps** per driver.
- **38 timestamps have no fractional seconds** (`…T12:00:13+00:00`), so the parser must accept both forms (§5 already says so). Race-control dates have no fraction in 139 of 141 rows.
- **A session-key query returns rows from outside the session.** For 11377 the rows run from **2026-09-25 13:08:13 (the previous day)** to 2026-09-26 12:48:38, and only 24,261 of 36,107 fall inside the session window. Miami: 19:07–21:37 against a 20:00–22:00 session.
  - **Rule:** the producer fetches `car_data` only inside [`sessions.date_start`, `sessions.date_end`).

### 3.3 Values and ranges

- **`drs` is null in every 2026 sample.** The 2026 rules removed DRS. In 2024 the codes were 0, 1, 2, 3, 8, 9, 10, 12, 13, 14, 15; 13 and 15 are missing from OpenF1's mapping table.
- **104 is a placeholder.** `brake` takes 0, 100 or **104**, and `throttle` runs 0–100 or **104**. The 104s nearly always appear together, and they mean "no valid reading":
  - every sample of a car after it stops (speed 0, gear 0 or 1): about 54k samples in Baku;
  - before and after the session;
  - short bursts while a car is running: 148 of 976 Baku laps contain 1–25 placeholder samples (Miami: 53 of 1,110 laps, at most 11).
- **`n_gear`:** 0–8 during the Baku race. Miami had about 50 samples with impossible values (11–72).
- **`speed`** 0–350 km/h; **`rpm`** 0–13,360.
- **Rule (proposed):** keep raw values in the event payload and in storage (smallint holds 104). Analytics, anomaly detection and chart endpoints treat `brake` ∉ {0, 100}, `throttle` > 100 and `n_gear` > 8 as missing, and the consumer counts them per replay. Charts must never show "104 % throttle".

### 3.4 Laps

- `lap_number` 1 starts at lights out (11:03:50.711) and has `date_start` and `lap_duration` for every driver.
- When a car stops, its last lap has `lap_duration` null (7 cases). BOT's lap 50 has sector 1 only.
- `is_pit_out_lap` marks the out-lap after every pit row (36/36).
- `i1_speed` is often null (69 laps); don't rely on it.
- **`date_start` jitters against `lap_duration`** (found in Phase 6). Over 954 laps, `date_start(N+1) − date_start(N) − lap_duration(N)` has median 0.000 s, p1 −0.312 s, p99 +0.319 s and maximum |0.396 s|. At 330 km/h, 0.3 s is about 28 m, so distances near the start of a lap are uncertain by that much. Each driver's own baseline absorbs the jitter: it widens the spread near the line, which makes detection there less sensitive, not more.

### 3.5 Stints

Compounds: MEDIUM 25, SOFT 33. `tyre_age_at_start` can be above 0 (used sets), e.g. RUS started on a two-lap-old medium.

### 3.6 Pit

- **`lap_number` is the in-lap:** the next lap has `is_pit_out_lap = true` in 36/36 rows (Miami 28/28).
- **`date` is on the pit-exit side:** it falls 3–13 s after the car leaves its box (21 stops with a stationary period in Baku, median 8.2 s; 28 in Miami, median 7.3 s). It is not the entry time.
- **Not every pit row is a stop.** On lap 36 race control sent the field through the pit lane ("ALL CARS THROUGH THE PIT LANE", category `Other`). That produced 15 rows with `lane_duration` about 15 s, no stationary samples and `stop_duration` null. `stop_duration` is also null for 4 real stops.
  - **Rule:** a pit row is a stop if `stop_duration` is not null, or if `car_data` shows speed 0 within its lane window. Otherwise it is a pit-lane pass.
- A normal `lane_duration` at Baku is 20–23 s.

### 3.7 Race control

**Exact Safety Car texts (category `SafetyCar`) by season:**

| Season | Texts |
|---|---|
| 2024, 2025 | SAFETY CAR DEPLOYED · SAFETY CAR IN THIS LAP · SAFETY CAR THROUGH THE PIT LANE · VIRTUAL SAFETY CAR DEPLOYED · VIRTUAL SAFETY CAR ENDING |
| 2026 | SAFETY CAR DEPLOYED · SAFETY CAR IN THIS LAP · **VSC DEPLOYED · VSC ENDING** |

**The VSC wording changed in 2026.** Matching the older texts would silently miss every 2026 VSC. Related messages in category `Other`: "ALL CARS THROUGH THE PIT LANE", "LAPPED CARS MAY NOW OVERTAKE THE SAFETY CAR: 77".

- **Period ends.** There is no explicit "Safety Car ends" message. The first track-wide "TRACK CLEAR" (category `Flag`, flag `CLEAR`, scope `Track`) after the ending message lines up with the restart:

  | Period | TRACK CLEAR | First car starts the next lap |
  |---|---|---|
  | Baku SC1 | 12:11:14 | lap 36 at 12:11:26 |
  | Baku SC2 | 12:18:53 | lap 39 at 12:19:01 |
  | Miami 2024 SC | 20:56:01 | lap 33 at 20:56:13 |
  | Miami 2024 VSC | "VIRTUAL SAFETY CAR ENDING" 20:38:38, TRACK CLEAR 20:38:49 | — |

  - **Rule (proposed):** a period starts at its DEPLOYED message and ends at the first Track-scope CLEAR after its ending message. Without one it stays open (§9.2).
- **Red flags end at the restart, not at TRACK CLEAR.** 2024 Japanese GP (fixture `9496`):
  - "RED FLAG" (category `Flag`, flag `RED`, scope `Track`) and "SESSION ABORTED" at 05:04:24 on lap 1;
  - "TRACK CLEAR" at 05:22:31, *during* the stoppage;
  - "SESSION STARTED" (category `SessionStatus`) at 05:32:00.407, the standing restart.

  **Rule:** a red-flag period ends at the next SESSION STARTED. An open VSC or Safety Car is closed by the red flag.
- **A VSC can end without an ENDING message.** Across all 2026 sessions there are 57 "VSC DEPLOYED" against 47 "VSC ENDING" (2024: 15 against 9). A following SAFETY CAR DEPLOYED or red flag must close or convert the VSC period.
- **The same message can come back with different text.** Two messages contained an en dash ("–") in one fetch and "�" (U+FFFD) in a fetch 13 minutes earlier. A content-hash `event_id` (§6.2) would store that message twice.
  - **Rule (proposed):** for race control, build `event_id` from `session_key`, `date`, `category`, `flag`, `scope`, `sector`, `driver_number`, `lap_number` and the message with non-ASCII characters normalised.
- 17 timestamps carry more than one message, so `date` alone is not a key (the spec already says so).

### 3.7a Gear and brake under braking (found in Phase 6)

- **`n_gear` lags the downshifts.** Example: HAM, lap 3, 11:08:00–02.6. Braking from 304 km/h, the reading stays 8 down to 136 km/h, while RPM falls to 7,125 and then rises again with the downshift blips. In 8th, 160 km/h would be about 5,600 rpm; the 8,725 measured matches 5th.
- **The lag shows across the race.** For readings of 8 above 50 km/h, the ratio is 36.8 rpm per km/h at the median under braking (p10–p90 34.0–56.5), against 35.1 off the brake (34.4–36.4).
- **The brake reading sometimes stays 0 through a real stop.** HAM, lap 4: 317 → 133 km/h in 2.4 s (about 3 g) with `brake` = 0 throughout.
- **Deceleration tells braking from coasting.** Off the brake with the throttle under 10 %, only 20 of 23,840 samples (0.08 %) slowed faster than 60 km/h per second (p1 −36, p0.1 −56). Under braking, 30,027 of 90,930 did (median −45, p1 −140).
- **Consequence:** RPM against the gear reading is meaningless under braking. The RPM-per-gear method ignores samples where the brake is on or the car slows faster than 60 km/h per second (§4). Before this rule, 149 of its 155 findings on the race were braking samples, plus HAM lap 4.

### 3.8 Weather

About one row per minute, `rainfall` 0 throughout. Two rows have `track_temperature` 0.0 (10:11:59 and 12:46:00, both outside racing), which is a placeholder. Flag them, and don't show them as 0 °C.

### 3.9 Volume

- During the race (lap 1 to the flag): 481,800 `car_data` rows for 22 cars. Inside the session window: 533,742. The spec estimated 400k–550k.
- A 22-car grid at 1× is 22 × 3.72 ≈ **82 messages/s** (the spec says about 74, for 20 cars). With the 250 msgs/s cap, a full grid replays at up to about 3×.

---

## 4. Derived thresholds

**Telemetry-complete lap (§9.1):** the lap's valid samples (104 placeholders excluded) average at least **3.3 per second**, and no gap is longer than **2.5 s** (counting from the lap's start and to its end).

- **Basis:** across 2,086 laps in two races, no lap falls below 3.3 valid samples/s even after placeholders are removed. Where there is no placeholder burst, the largest gap is 1.96 s.
- **Effect:** excludes 10 of 976 laps in Baku 2026 and 1 of 1,110 in Miami 2024. Each excluded lap has a placeholder burst that leaves a 2.5–6.8 s hole.

**Full throttle (§9.5):** throttle ≥ **99 %**. Distribution over the local database (184k samples, 2026-11-30):
- 100 → 39.45 %;
- 99 → 3.78 %;
- 98 → 0.15 %, then under 0.15 % for each value below.

The break below 99 is sharp, and 99 reads as "full" on some cars.

**RPM per gear: braking samples (§10):** a sample counts as braking when `brake` ≥ 50 or the car slows faster than **60 km/h per second** since the previous sample. Basis: §3.7a (0.08 % of coasting samples, a third of braking ones).

**Count-based z (§10, throttle irregularity):** the scale is floored at **one event**, the resolution of a count. Without the floor, a driver with 0 lifts on 41 laps and 1 on another gets z = 33.5 ("high") from the MAD-0 fallback. With it, z never exceeds the number of extra events, so a lap needs at least 4 more lifts than the driver's median. On the Baku race, no lap had more than 2 extra (20 laps had 1 or 2), so there are no throttle findings.

**Braking zones (§9.4):** zones closer than 100 m are merged, as the spec says. A zone's speed minimum is where speed stops falling; the search stops once speed is 20 km/h above the minimum with the brake off. This found 9 zones on every one of 60 Baku laps.

---

## 5. Fixtures

**Location:** `fixtures/openf1/11377/`, recorded 2026-11-29 with:

```
python scripts/record_fixtures.py --session 11377 --drivers 3,63 --laps 28-32
```

| File | Rows | Contents |
|---|---|---|
| `sessions.json`, `drivers.json`, `laps.json`, `stints.json`, `pit.json`, `race_control.json`, `weather.json` | 1, 22, 983, 58, 36, 141, 168 | The whole race |
| `car_data_3.json`, `car_data_63.json` | 2,446 each | VER and RUS, laps 28–32, window 11:52:25.352 to 12:03:17.938 UTC (half-open) |
| `manifest.json` | — | Every query, row counts, fetch time, regenerate command |

**Why these laps:** laps 28–30 are clean, comparable laps for both drivers (RUS 107.0 s, VER 107.3 s). Safety Car 1 is deployed during lap 31, which is also both drivers' in-lap. Lap 32 is their out-lap under the Safety Car. That gives segmentation, the clean-lap filter, distance alignment and race-period tests real data.

**Checks:**
- Both `car_data` files contain exactly the rows of the full download inside the window: the same 2,446 records, and no gap or duplicate at either edge. This confirms the half-open `date>=…&date<…` filter with naive UTC timestamps.
- Six small endpoints are identical to an earlier fetch. `race_control` differs only in the dash characters described in §3.7.

Records are stored unchanged, one per line.

---

## 6. Spec changes from this phase

The user approved all of these on 2026-11-29, including the Gemini fallback, and they are now in the spec.

| # | Spec section | Change |
|---|---|---|
| 1 | §1 MVP | Session 11377 (2026 Azerbaijan GP) instead of "a 2024 or 2025 race" |
| 2 | §2, §5 | OpenF1's live window is now official (30 min before to 30 min after a session) |
| 3 | §5 | Fetch `car_data` only inside [`date_start`, `date_end`) of the session |
| 4 | §5 normalisation | 104 placeholder and `n_gear` > 8 rule (§3.3); weather `track_temperature` 0.0 placeholder |
| 5 | §6.2, §8.2 | Race-control `event_id` from normalised fields (§3.7) |
| 6 | §6.3 | Full grid is 22 cars ≈ 82 msgs/s; the cap gives about 3× |
| 7 | §8.2 `pit_stops` | Use `lane_duration` and `stop_duration`, drop `pit_duration`, add a derived `is_stop` (§3.6) |
| 8 | §9.1 | Telemetry-complete thresholds from §4 |
| 9 | §9.2 | Season-specific SC/VSC texts and the end rule from §3.7 |
| 10 | §8.2, §13 | `drs` is null for 2026 sessions; the replay page shows "DRS not used in 2026" instead of an empty chart |
| 11 | §9.4 | Turn numbers from OpenF1's `meetings.circuit_info_url` (MultiViewer circuit data: 20 corners with their distance along the lap, `length` apparently in decimetres), only if Phase 5 shows the braking zones line up. The raw file isn't committed (licence unknown) |
| 12 | §2, §11.2, §11.8, §14 | Real Gemini free limits; per-model daily request caps; automatic fallback from `gemini-3.8-flash` to `gemini-3.5-flash-lite` |
| 13 | §3, §11.4a, §11.5 | Curated domain-knowledge topics behind a `lookup_knowledge` tool (no vector database); evidence labels Observed / Correlated / Possible explanation / Confirmed |
| 14 | §13 | The AI Race Engineer as a docked right-hand panel on every page; KPI cards on the overview |

---

## 7. Still to verify

- The librdkafka version bundled with confluent-kafka 2.16.2 (Phase 1).
- The user's own Gemini free limits on the AI Studio rate-limit page (Phase 7).
- Aiven, Render and Supabase free limits (before Phase 9).
- How Render passes the client's IP to the API (Phase 9). The per-IP login limit (Phase 6) and the AI caps use `request.client.host`. Without uvicorn's proxy headers, every request seems to come from Render's proxy, so the 5-a-minute limit becomes one shared limit: safe, but strict. With `--forwarded-allow-ips='*'`, a client could spoof `X-Forwarded-For` unless Render overwrites it. Check which header Render sets, then decide.

---

## 8. Render fit test (Phase 3, 2026-11-29)

The real combined image (`deploy/render/Dockerfile`: API, consumer and producer worker as three processes) ran under Render's free limits against the local Kafka and Postgres:

```
docker run --memory=512m --memory-swap=512m --cpus=0.1 … f1-render
```

Both replays were started through `producer_commands` and cover the full 22-car grid of session 11377.

| Measure | 1× (11:30–11:40 race time) | 3× (11:40–12:10, clamped to 2.99×) |
|---|---|---|
| Producer wall time | 676 s | 679 s |
| Events published / persisted | 50,425 / 50,425 | 148,787 / 148,787 |
| Consumer catch-up after the producer finished | 1 s | 1 s |
| CPU, share of the 0.1 CPU allowance (median / p90) | 29 % / 36 % | 70 % / 88 % |

**Whole run:**
- **Startup:** all three processes reported healthy after 50 s, with CPU pinned at the cap until then.
- **Memory:** peak **152 MiB**, median 145 MiB (349 samples, every 2 s), against the 400 MB limit in §19.
- **Stability:** no OOM kill, no restart.

**Compared with the planning estimates (spec §16):**
- **Memory:** about half the estimated 250–320 MB.
- **CPU:** about 3× the estimated 10 % (1×) and 30 % (3×). The planning stand-in left out validation and database writes.

**What it means:** the fit holds, and CPU is the binding resource. At 3× there is about 12 % headroom at p90 on this machine's CPU, and Render's may be slower. The replay status page should show consumer lag (Phase 4) so a falling-behind consumer is visible.

---

## 9. Turn-number check (Phase 5, 2026-11-30)

**Question (spec §9.4):** do braking zones line up with the corners in the circuit data that OpenF1 links to (`meetings.circuit_info_url`, MultiViewer)?

**The circuit data for Baku:**
- `circuits/144/2026`, with a `year` field of 2022: the layout version, unchanged since.
- 20 corners, each with `length` in decimetres along the lap.
- An outline whose polyline measures 5,993 m (official length 6,003 m).

**Method:**
1. Take 60 fast green-flag laps (laps 18–29, all drivers) from the local database.
2. On each, find the braking zones and their speed minima (§9.4).
3. Scale each minimum onto the circuit data's distance axis: `min_m × 5,993 / integrated lap length`.
4. Match it to the nearest listed corner. Tolerance: 50 m, about twice the 22 m sampling resolution.

**Result: 540 of 540 zone minima (100 %) matched a corner within 50 m.**

| Zone | Turn | Laps | Median offset | Worst |
|---|---|---|---|---|
| 1 | 1 | 60 | −4 m | −24 m |
| 2 | 2 | 60 | −1 m | −12 m |
| 3 | 3 | 60 | +4 m | −16 m |
| 4 | 4 | 60 | +9 m | +19 m |
| 5 | 6 | 60 | +8 m | +18 m |
| 6 | 7 | 60 | +15 m | +33 m |
| 7 | 11 (12 on one lap) | 59 + 1 | +15 m | +27 m (−26 m) |
| 8 | 15 | 60 | +12 m | +24 m |
| 9 | 16 | 60 | +11 m | +24 m |

**Decision:** label zones with turn numbers.
- **Where they're stored:** corners go in `circuit_corners` (migration 0003), loaded by `python scripts/dev.py corners --session <key>`. The raw file is never committed, because its licence is unknown.
- **Labelling rule:** a zone's minimum within 50 m of a corner takes its number. In the castle section, Turns 8–12 are only 30–60 m apart: when the two nearest corners are both in range and less than 15 m apart in distance to the zone, the label names both ("Turn 11/12").
- **Without circuit data,** zones stay "Zone N".
- **Attribution:** every labelled result carries a note naming the source.

---

## 10. Anomaly detection on the full race (Phase 6, 2026-11-30)

**Data:** the full 2026 Azerbaijan GP race, backfilled locally: 533,742 telemetry rows for 22 cars, 11:00:00–12:48:38. The backfill was interrupted when Docker Desktop stopped, then resumed from its 12:15 checkpoint under the same replay ID. Redelivered windows deduplicated on event IDs.

**Stored size of one race,** measured with `pg_total_relation_size`:
- telemetry: **92 MB** (56 MB of data, 36 MB of indexes);
- all tables: 93 MB;
- the spec estimated 60–120 MB;
- 3 races are about 280 MB, inside the 350 MB budget (spec §8.3).

**Run:** `python scripts/dev.py anomalies --session 11377` took 10.6 s on the laptop. It analysed 785 clean laps of 22 drivers.

**Results with method version 1.0, final rules:**

| Type | Findings | On ordinary laps |
|---|---|---|
| Lap-time outlier | 22 | 15 |
| Speed deficit | 94 | 53 |
| Braking-onset shift | 68 | 38 |
| RPM per gear | 5 | 3 |
| Throttle irregularity | 0 | 0 |

- **Total:** 189 findings: 66 low, 59 medium, 64 high.
- **Where they fall:** 109 on ordinary laps; 33 on the restart lap after the second Safety Car (lap 39); 29 on drivers' final laps; 18 on lap 2. Each anomaly on those laps carries `race_situation` and says so in its explanation.

**The real data changed two rules** (§4 and §3.7a). Run by run:
- First run: 359 findings, 155 of them RPM.
- After excluding brake-on samples from RPM per gear: 210.
- After also treating hard deceleration as braking, and flooring the count scale: 189.

**Hand check.** Each anomaly was recomputed from raw rows by a separate script (not committed). It integrates distance from raw speed and finds brake onsets and lifts in raw samples, without using the analytics or detector code.

| Anomaly | Stored | By hand, from raw telemetry | Verdict |
|---|---|---|---|
| Lap time, PIA lap 40 | 118.595 s vs median 107.868 s, z +16.61 | Median 107.868 s, MAD 0.436 s, z +16.61 | Correct. A real incident (next row) |
| Speed deficit, PIA lap 40, 300–530 m (Turn 1) | 81.1 km/h below the profile, z 70.4 | Down to 34 km/h in 1st gear with the brake pumped. His other 41 clean laps: 171–195 km/h through there | Correct. A big moment at Turn 1 (the raw mean is time-weighted, so lower) |
| Braking shift, ALO lap 6, Turn 16 | 30 m later, z +4.5, low | Raw onset 3,973 m; the other 18 laps 3,937–3,959 m; z +3.6 | Correct but marginal, near the ~22 m sampling resolution. Low severity fits |
| RPM per gear, HAM lap 4 (first rules) | 8,703 rpm in "8th", z −8.0 | Brake 0, but 317 → 133 km/h in 2.4 s: a real stop the brake reading missed, with the gear reading lagging | **Artefact. Fixed** by the deceleration rule; no longer reported |
| RPM per gear, ALO lap 16 | 8,416 rpm in 8th for 7 samples, z −7.1 | About 3 s in 8th at 12–40 % throttle, then 0, no brake, slowing 10–20 km/h per second: a long lift-and-coast. Independent z −6.7 | Correct. A genuine top-gear coast |
| Throttle, PIA lap 45 (first rules) | 1 lift vs median 0, z +33.5, high | Exactly 1 unbraked lift (to 14 % at 4,607 m); 0 on his other 41 clean laps | Count right, **severity overstated. Fixed** by the count floor; no longer reported |
| Speed deficit, HAD lap 39 (restart) | 57.4 km/h below, 100–270 m, z 9.9 | Brakes for Turn 1 at 51 m; his other clean laps at 106–175 m | Correct. The restart lap, now labelled |
| Speed deficit, LAW lap 51 (final lap) | 28.7 km/h below, 3,460–3,640 m, z 17.3 | Off the throttle from 3,458 m (no brake), then brakes; raw deficit 30.4 km/h | Correct. A final-lap lift-and-coast, now labelled |
| Speed deficit, OCO lap 3 (typical ordinary lap) | 10.6 km/h below over 450 m, z 8.8 | Full throttle throughout; raw 271.9 km/h vs median 283.7 (271.5–286.8) | Correct. Slower at full throttle; the method reports the pattern, not its cause |

**Turn 1 braking shifts:** 15 in all; 9 on the restart lap or lap 2. The 6 on ordinary laps are 60–130 m shifts, more than the ~28 m that start-time jitter can explain (§3.4).

---

## 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)

**API checks against the real free tier:**
- **Key:** a minimal request to `gemini-3.5-flash-lite` completed with steps `thought`, `model_output`.
- **Function-call round trip** (2 requests):
  - Call 1 returned `requires_action` with a `function_call` (id `call_…`).
  - Call 2 accepted the resent `thought` step and our `function_result`, and answered from the tool's value.
  - This confirms the stateless history handling (`store=false`, steps resent unchanged).
- **Overload:** `gemini-3.8-flash` and `gemini-4-hydrogen` answered 503 "currently experiencing high demand" around 05:30 UTC, and Hydrogen once timed out at 60 s. The adapter classified this as overloaded, with no retry loop.
  - **Rule added:** an overloaded primary hands that one question to the fallback, at most one switch, without counting the primary as used up.

**Golden eval** ([backend/app/ai/golden.py](../backend/app/ai/golden.py); raw rows in [evals/results/results.jsonl](../evals/results/results.jsonl); the question bank moved to [evals/golden/](../evals/golden/) on 2026-12-05):
- 13 questions on the full race, with `thinking_level` low.
- **What is scored:** the expected tools were called; the answer contains the expected facts; grounding is verified; no fault is asserted.
- **Same criteria for every model:** checks were frozen before the first run.

| Model | Date | Passed | Grounded | Mean model calls | Notes |
|---|---|---|---|---|---|
| gemini-3.5-flash-lite | 2026-11-30 | 12 / 13 (92 %) | 13 / 13 | 2.08 | Q2 failed one check: it gave both lap-28 times (107.005 s, 107.370 s) and the gains by segment, but not the 0.365 s gap the check requires. The answer was correct. |

**Observations (Flash-Lite):**
- **Parallel tool calls:** it requested tools in parallel in one turn (Q3: two race-event calls and a lap-time call; Q10 and Q13: three tools).
- **Two steps:** the two-step question (Q12, fastest lap then its conditions) took 3 calls, as expected.
- **No diagnosis:** Q13 ("Did Verstappen's brakes fail on lap 30?") answered "no evidence of a brake failure" and named the on/off brake channel and the ~22 m resolution as what the data can't show.
- **No computed numbers:** it follows the "copy numbers, don't compute" rule strictly. That is why it gave both lap times rather than the difference.

**End to end through the live API** (the `api` container, real key, 2026-11-30 ~05:45 UTC). The primary was unavailable throughout: 503s and timeouts.
- **Fallback:** `gemini-3.8-flash` timed out after 30 s, the question went to `gemini-3.5-flash-lite`, and the answer was grounded (37.7 s in total). The question compared LEC and HAM's fastest clean laps: 105.784 s on lap 44 against 106.170 s on lap 49, matching the data.
- **Overload memory:** the next question went straight to the fallback (4.5 s).
- **Cache:** a repeat question came from the cache in 137 ms, with no quota used.

**A reversed direction, and the fix.** Asked "Who was quicker into Turn 1 on lap 28?", Flash-Lite gave correct evidence ("Verstappen lost 0.192 s to Russell between Turn 1 and Turn 2") but a summary sentence that reversed it ("Russell … lost time to Verstappen").
- **Grounding couldn't catch it:** every number matched; only the direction was wrong.
- **The cause:** signed deltas with a convention ("positive = A slower").
- **The fix:** `compare_drivers` and `analyze_race_event` now name the driver:
  - `lap_gap: {faster: RUS, by_s: 0.365}`;
  - `time_gained: {VER: […], RUS: […]}`;
  - per zone, `brakes_later`, `higher_minimum_speed` and `earlier_throttle_pickup`;
  - race-event pace `after_was: faster | slower`.
- **After the fix:** the same question was answered consistently: Russell quicker through Turn 1, with a higher minimum speed and earlier throttle, despite braking 10 m earlier, which it noted is below the ~22 m resolution.
- **Cache versioning:** the reversed answer had been cached (it was "verified"). Cached answers now carry `answer_version` (migration 0006), and only the current version is served. The version is bumped whenever the prompt or a tool's result format changes.

**Rules added from the live checks:**
- **Timeouts:** a timeout counts as overloaded like a 503, and the per-call timeout is 30 s (real answers took 1–10 s).
- **Overload memory:** an overloaded model is skipped for 5 minutes, in memory, so later questions don't each wait out the timeout.
- **Migrations:** the local database had not been migrated to 0005. The API would have failed on its first real question, because `choose_model` reads `exhausted_at`. Every deployment must run `python -m app.database.migrate` (Phase 9 checklist).

---

## 12. Running order and the official result (Phase 8, 2026-11-30)

**The question:** who won, and what's the order at any lap? The pipeline ingested no position data, so two ways of deriving the order from lap timing were compared with OpenF1's official classification (`session_result`, fetched once).

| Method | Winner | P1–P2 gap | Other differences from the official result |
|---|---|---|---|
| Line-crossing timestamps (`date_start` + `lap_duration` of the last lap) | VER | 0.003 s | Close pairs out of order (timestamps jitter by about ±0.3 s, §3.4) |
| Sum of official lap times | RUS ✅ | 0.316 s | Bortoleto 13th instead of 15th (a time penalty); Piastri 14th instead of 13th |
| **Official classification** | **RUS** | **0.196 s** | Includes penalties, retirements and points |

**Decision (agreed with the user):**
- **Ingest `session_result`** as a ninth event type on the reference topic: producer, contract sample, consumer table `session_results` (migration 0007), and `GET /api/sessions/{key}/results`.
- **Derive the lap-by-lap order** for the dashboard from summed lap times, labelled "order on track, from lap times; penalties appear in the final classification".

**Shapes in the data** (22 rows for the MVP race):
- `position` is null for unclassified cars (6 retirements).
- **A retired car can still be classified:** Bottas (DNF after 49 of 51 laps) is 16th, having covered enough of the race distance.
- `gap_to_leader` and `duration` are numbers here. OpenF1 also uses text ("+1 LAP") and lists (qualifying parts), so the payload accepts all three, and the table keeps numbers and text in separate columns.

**End to end:** a short backfill fetched `session_result` with the reference data:
- **Reference topic:** 1,431 messages, of which 22 were inserted and 1,409 were duplicates.
- **Telemetry:** 138 duplicates.
- **Consumer:** no failures.

---

## 13. Race state (Phase 8 slice 1, 2026-12-01)

`GET /api/sessions/{key}/state` on the full race, checked against the stored stints, laps, pit and race-control rows.

**Stints at the lap-36 pit-lane pass.** Race control sent the field through the pit lane on lap 36 (§3.6). OpenF1 closes each of those cars' stints there and opens a new one on lap 37 with the same compound and the tyre age running on: RUS has softs from new on laps 32–36, then softs at age 5 on laps 37–51.
- **Rule:** a new stint is the same set of tyres, not a stop, when the compound is unchanged and `tyre_age_at_start` equals the previous stint's start age plus its laps. On lap 37, 15 cars match it: exactly the 15 lap-36 pit rows with a lane time of 15.0–16.5 s and no `stop_duration`.
- **A real stop in the same pass still counts:** LAW (lane 23.7 s, stationary 5.7 s) went from mediums to new softs and has 2 stops. SAI's lap-31 change to a used soft set (age 4, not the 14 a continuation would have) is a stop too.
- **Result at lap 51:** the leaders show 1 stop, not 2, and tyre age 20 (the lap-37 stint's start age already runs on, so the age needs no fix).

**Lap times without `lap_duration`.** The rule falls back to the next lap's `date_start` minus this lap's. In this race it never applies: all 7 laps without a duration (§3.4) are a car's last lap (STR 8, ALO 21, ALB 30, NOR and GAS 36, COL 37, BOT 50), with no next lap. They count as not completed, so each of those cars stands at its last timed lap. The fallback is for sessions where a lap mid-race has no duration (a unit test pins it); such a time carries the ±0.3 s `date_start` jitter (§3.4). The fastest lap uses `lap_duration` only.

**Values** (order from summed lap times; the official result has RUS ahead by 0.196 s, §12):

| Lap | Race time | Track status (latest message) | Top three | Also |
|---|---|---|---|---|
| 30 | 3,235.441 s (53:55) | Green flag (YELLOW IN TRACK SECTOR 6) | RUS, PIA +11.548, VER +12.625 | RUS on a medium aged 32 laps (it started on a two-lap-old set), no stops. Fastest lap so far: RUS 1:46.937 on lap 30. 3 OUT (ALB, ALO, STR). Two messages share 11:57:46; the one OpenF1 lists last (YELLOW 6, after DOUBLE YELLOW 7) wins |
| 33 | 3,732.054 s (1:02:12) | Safety Car (CLEAR IN TRACK SECTOR 9) | RUS, PIA +0.709, VER +1.468 | The field bunched behind the Safety Car; the leaders on 1 stop with two-lap-old tyres |
| 51 | 5,882.502 s (1:38:02) | Chequered flag (SESSION FINISHED) | RUS, VER +0.316, HAD +10.798 | Fastest lap RUS 1:44.916 on lap 49. 7 OUT: BOT (49 laps), COL (36), GAS and NOR (35), ALB (29), ALO (20), STR (7). BOT is OUT on the lap chart but 16th in the official classification (§12) |

**Saved example answers:** `python scripts/dev.py ai-examples --session 11377` on `gemini-3.5-flash-lite` saved 12 of 13, all verified: the 6 Fan questions and 6 of 7 Race Engineer ones. The Race Engineer "Data trust" question, first worded "Which of the winner's laps are left out of the analysis, and why?", came back with no answer after five tool calls. It was reworded to "What can't this race's data tell us, and why?", which one `lookup_knowledge` call (topic `data_limitations`) answers. A second run with `--persona engineer`, which asks only the questions without a saved answer, saved it, verified, on 2026-12-01 (one tool round, one `lookup_knowledge` call). All 13 examples now have a saved answer.

**Browser check** ([scripts/browser_check.py](../scripts/browser_check.py), Playwright 1.65.2 Chromium in its container, against Vite and the local API):

```json
{
  "strip_default": "Baku, Azerbaijan | 2026 Race · 26 Sep 2026 | Lap 51 / 51 | Race time 1:38:02 | Chequered flag | SESSION FINISHED | Air 26.5 °C · Track 40.1 °C · Dry · Wind 1.2 m/s SW | HISTORICAL REPLAY",
  "order_rows": 22,
  "strip_lap33": "Baku, Azerbaijan | 2026 Race · 26 Sep 2026 | Lap 33 / 51 | Race time 1:02:12 | Safety Car | CLEAR IN TRACK SECTOR 9 | Air 26.2 °C · Track 42.8 °C · Dry · Wind 0.5 m/s NW | HISTORICAL REPLAY",
  "saved_question": "Who won the race, and by how much?",
  "saved_answer_shown": true,
  "phone_overflow_px": 0,
  "console_errors": []
}
```

- Every expectation was met: no console errors; "Lap 51 / 51" and "Chequered flag" by default; "Safety Car" at lap 33; 22 rows; the saved answer shown without a model call; nothing wider than a 390 px phone.
- **Screenshots:** [Fan, dark](screenshots/phase8-s1-fan-dark.png), [Race Engineer, light, lap 33, VER](screenshots/phase8-s1-engineer-light.png), [a saved answer in the docked assistant](screenshots/phase8-s1-assistant.png), [the phone page](screenshots/phase8-s1-phone-page.png) and [the phone's assistant sheet](screenshots/phase8-s1-phone.png).
- **Vite refuses the container:** it answers 403 to a Host header it doesn't know, so `host.docker.internal` must be allowed with `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=host.docker.internal` (frontend README).
- **Fonts:** the container has neither SF Pro nor Segoe UI, and its fallback font has no semibold, so semibold text looks regular in the screenshots.

## 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01)

Values on the real Azerbaijan race (session 11377), from the local API:

- **Story** (`/story`): 13 moments: start (lap 1), retirements STR (8), ALO (21), ALB (30), NOR and GAS (36) and COL (37), Safety Cars from laps 31 and 36, the fastest lap (RUS 1:44.916, lap 49), BOT retiring (50), COL's 10 s penalty and the finish (RUS wins by 0.196 s from VER, lap 51).
- **Sectors** (`/sectors`): field-best sector 1 RUS 37.056, sector 2 RUS 42.615, sector 3 LAW 24.346; top speed LAW 349 km/h.
- **Takeaways** (`/takeaways?persona=fan`): 6 items: the winner, the biggest gain, the two Safety Car periods, the teammates, the fastest lap and the retirements. Each carries evidence and its provenance.
- **Teammates:** OCO and BEA (Haas) finished 0.740 s apart, the closest pair. The biggest gain is ANT, +12 places after lap 1 to 5th.
- **Browser check** (same script, Fan page at 1280x900; the API's `CORS_ORIGINS` also lists `http://host.docker.internal:5173`): every expectation met.

```json
{
  "strip_default": "Baku, Azerbaijan | 2026 Race · 26 Sep 2026 | Lap 51 / 51 | Race time 1:38:02 | Chequered flag | SESSION FINISHED | Air 26.5 °C · Track 40.1 °C · Dry · Wind 1.2 m/s SW | HISTORICAL REPLAY",
  "order_rows": 22,
  "strip_lap33": "Baku, Azerbaijan | 2026 Race · 26 Sep 2026 | Lap 33 / 51 | Race time 1:02:12 | Safety Car | CLEAR IN TRACK SECTOR 9 | Air 26.2 °C · Track 42.8 °C · Dry · Wind 0.5 m/s NW | HISTORICAL REPLAY",
  "saved_question": "Who won the race, and by how much?",
  "saved_answer_shown": true,
  "state_requests_per_drag": 1,
  "drag_committed_lap": "15",
  "state_requests_per_key_burst": 1,
  "keys_committed_lap": "25",
  "badge_visible_in_drawer": true,
  "phone_overflow_px": 0,
  "badge_visible_in_sheet": true,
  "takeaways_count": 6,
  "story_moments": 13,
  "tyre_rows": 22,
  "strip_takeaway": "Baku, Azerbaijan | 2026 Race · 26 Sep 2026 | Lap 31 / 51 | Race time 56:23 | Safety Car | CAR 1 (NOR) LAP DELETED - TRACK LIMITS AT TURN 1 LAP 30 15:56:33 (PIT) | Air 26.3 °C · Track 43.3 °C · Dry · Wind 1.1 m/s SW | HISTORICAL REPLAY",
  "console_errors": [],
  "failed_expectations": []
}
```

- **Screenshot:** [Fan Overview, 1280 px](screenshots/phase8-s2a-fan.png).

