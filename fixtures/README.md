# 🧾 Fixtures

> **Real race data, frozen for tests.** Trimmed responses recorded from OpenF1 and stored exactly as they came back, quirks included. The producer and backend tests run against these files, so **no test ever calls OpenF1**.

---

## 📁 What's here

```
fixtures/openf1/
├── 11377/   🇦🇿 2026 Azerbaijan GP, race: the main test session
│   ├── manifest.json          # 📋 every query, its row count, when it was fetched
│   ├── sessions.json · drivers.json · laps.json · stints.json · pit.json
│   ├── race_control.json · weather.json · session_result.json      # whole session
│   ├── car_data_3.json        # 🏎️ telemetry, Verstappen (car 3), laps 28–32
│   └── car_data_63.json       # 🏎️ telemetry, Russell (car 63), laps 28–32
├── 9507/    🇺🇸 2024 Miami GP: race_control.json (VSC + Safety Car, 2024 wording)
└── 9496/    🇯🇵 2024 Japanese GP: race_control.json (red flag on lap 1, standing restart)
```

| Session | Why it's here |
|---|---|
| `11377` | The race the whole platform is built and verified on |
| `9507` | Race-control wording changed in 2026 ("VSC DEPLOYED" vs "VIRTUAL SAFETY CAR DEPLOYED"); tests need both |
| `9496` | A red flag where TRACK CLEAR comes 10 min **before** the restart, so the period must end at "SESSION STARTED" |

---

## 🧪 Kept raw on purpose

Records are stored **one per line, exactly as OpenF1 returned them**. That includes the odd bits the code must handle:

- 🔢 `brake: 104` / `throttle: 104` placeholders (~11 % of Baku samples)
- ⚙️ `n_gear` readings of 11–72
- 🔤 the same race-control message coming back with an en dash once and `�` the next time

Cleaning them here would hide exactly the bugs the tests exist to catch. See [verification-notes §3](../docs/verification-notes.md).

---

## 🔄 Re-recording

Each folder's `manifest.json` holds the exact command, for example:

```bash
python scripts/record_fixtures.py --session 11377 --drivers 3,63 --laps 28-32
# or, for the MVP session:
python scripts/dev.py fixtures
```

> ⚠️ **Run it outside F1 session weekends.** OpenF1 treats data as live from 30 minutes before a session until 30 minutes after it, and locks free users out of *everything* in that window, past races included.

After re-recording, regenerate [`contracts/`](../contracts/README.md) too: `python scripts/dev.py contracts`.

---

## 📄 Source and licence

[OpenF1](https://openf1.org) is an unofficial, community-run project, not associated with Formula 1. It's intended for personal, educational and non-commercial use under **CC BY-NC-SA 4.0**. These fixtures are included for non-commercial testing, with credit to OpenF1.
