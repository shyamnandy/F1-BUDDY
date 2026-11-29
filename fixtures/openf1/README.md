# OpenF1 fixtures

Real, trimmed responses from [OpenF1](https://openf1.org), used by the producer and backend tests so that no test calls OpenF1.

- One folder per session: `<session_key>/`. Each holds the small endpoints for the whole session, `car_data` for a few drivers over a short lap range, and a `manifest.json` that records every query, its row count and when it was fetched.
- Regenerate a folder with the command in its `manifest.json`, for example `python scripts/record_fixtures.py --session 11377 --drivers 3,63 --laps 28-32`. Run it outside F1 session weekends: OpenF1 treats data as live from 30 minutes before a session until 30 minutes after it.
- Records are stored exactly as OpenF1 returned them, one per line. Placeholder values such as `brake: 104` are part of the real data and are kept on purpose (see `docs/verification-notes.md`).

**Source and terms.** OpenF1 is an unofficial, community-run project, not associated with Formula 1. It is intended for personal, educational and non-commercial use, and its site states the CC BY-NC-SA 4.0 licence. These fixtures are included for non-commercial testing, with credit to OpenF1.

Extra race-control fixtures (whole session, used by the race-period tests):
- `9507/race_control.json`: 2024 Miami GP race (VSC and Safety Car, 2024 wording).
- `9496/race_control.json`: 2024 Japanese GP race (red flag on lap 1, standing restart).
