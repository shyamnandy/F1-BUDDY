# Challenges

Problems actually met while building the platform, and what was done about each. Evidence and dates are in `docs/verification-notes.md`.

## Data source (OpenF1)

**The requested race didn't exist.** The plan was to use the 2026 Bahrain GP, but OpenF1 marks that whole weekend `is_cancelled: true` (as is Saudi Arabia 2026).
- *What we did:* chose the 2026 Azerbaijan GP (session 11377) after checking it against the selection rules: dry, Safety Car periods, complete car data.

**OpenF1 shuts out free users during live sessions, past races included.** During the 2026 Qatar GP, every request returned HTTP 401: "Live F1 session in progress. Global API access (including past sessions) is restricted to authenticated users until the session ends."
- *What we did:* the producer treats 401/403 as "source temporarily unavailable". It pauses the replay with that reason, and `resume` retries. Demos and backfills shouldn't be scheduled during F1 sessions.

**Race-control wording changed between seasons.** In 2026, "VIRTUAL SAFETY CAR DEPLOYED / ENDING" became "VSC DEPLOYED / VSC ENDING". Code matching the older texts would silently find no VSC periods in 2026.
- *What we did:* keep one table of verified texts per season, and test against real messages from the fixtures.

**Telemetry contains placeholder values.** `brake` and `throttle` read 104 about 11 % of the time during the Baku race: for cars that had retired, before and after the session, and in short bursts while cars were running. `n_gear` sometimes read 11–72 (2024 Miami).
- *What we did:* store the raw values, count them, and have analytics and charts treat them as missing. A lap with a placeholder burst fails the telemetry-complete check.

**Not every pit row is a pit stop.** Under the second Safety Car at Baku, race control sent the whole field through the pit lane, which produced 15 pit rows with no stop.
- *What we did:* derive an `is_stop` flag from `stop_duration`, or from the car being stationary.

**The same message came back with different characters.** Two fetches 13 minutes apart returned one race-control message with an en dash in one and "�" in the other. A content-hash ID would have stored it twice.
- *What we did:* race-control event IDs hash the key fields plus the message reduced to ASCII.

**A query for one session returns car data from outside it.** `car_data?session_key=11377` starts the previous day.
- *What we did:* the producer always fetches inside the session's own start and end times.

**Red flags don't end at TRACK CLEAR.** For Safety Cars and VSCs, the track-wide TRACK CLEAR lines up with the restart. During the 2024 Japanese GP red flag, though, TRACK CLEAR came 10 minutes *before* the race resumed: the cars were still in the pit lane. Applying the Safety Car rule would have ended the period early and counted stoppage laps as racing.
- *What we did:* a red-flag period ends at the next "SESSION STARTED" message. This is tested on the real messages from that race.

## Engineering

**The publish-rate limiter could spin forever.** Its wait loop re-checked the clock after sleeping off a token deficit. When the deficit fell below the clock's resolution (5.6e-14 s against a clock reading 1000.0), the clock never advanced, and the engine tests hung.
- *What we did:* rewrote it as a debt-based token bucket: it sleeps once and credits the time on the next call, with no loop. The test that hung now passes.

**Vitest "failed to find the current suite" on Windows.** Every frontend test file failed before a single test ran, even a three-line test importing only `vitest`, in both the jsdom and node environments. Two first guesses were wrong: hooks in setup files, and the order setup files run in. The cause was the working directory's drive letter. Started from `c:\dev\…` (lower case), Vitest resolved its own modules as both `c:/…` and `C:/…`, loaded two copies of its runner, and the test file registered with the wrong one.
- *What we did:* run the frontend tools from `C:\…`, which is what normal Windows terminals use. CI on Linux isn't affected. The frontend README notes it.
