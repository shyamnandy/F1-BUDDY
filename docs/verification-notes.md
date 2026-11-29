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
| OpenF1 endpoints | 8 endpoints used | 18 exist; `session_result` (official classification, DNF flags) and `starting_grid` could replace guesses made from `laps` | /docs | Optional later; MVP unchanged |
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
- The real stored size of one race (`pg_total_relation_size`, Phase 3).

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
