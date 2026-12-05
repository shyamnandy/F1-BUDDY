# 📜 Contracts

> **The handshake between the producer and the backend.** One sample Kafka event per event type, built from real OpenF1 data. Both apps are tested against these same files, so the thing that writes events and the thing that reads them can't quietly drift apart.

---

## 🤝 How it keeps two apps honest

```
                  📜 contracts/events/*.json
                    ↗                     ↖
  📡 producer/app/events.py          ⚙️ backend/app/schemas/events.py
     "I still BUILD exactly this"       "I still ACCEPT every one of these"
     (test fails if output differs)     (test fails if any is rejected)
```

| Side | Test | Fails when… |
|---|---|---|
| 📡 Producer | `producer/tests/test_contract_samples.py` | what it builds from the fixtures no longer matches these files |
| ⚙️ Backend | `backend/tests/unit/test_event_contracts.py` | its envelope validation rejects any of these files |

Change the envelope on one side only and CI goes red on the other.

---

## 📁 What's here

```
contracts/events/
├── 🏎️ car_data.json         # one telemetry sample      → f1.telemetry.raw
├── 🗓️ session.json          # the session               ┐
├── 👤 driver.json           # a driver                  │
├── ⏱️ lap.json              # a lap                     │
├── 🛞 stint.json            # a tyre stint              ├→ f1.session.reference
├── 🔧 pit.json              # a pit-lane passage        │
├── 🚩 race_control.json     # a race-control message    │
├── 🌦️ weather.json          # a weather reading         │
└── 🏆 session_result.json   # an official result row    ┘
```

Every file is the full envelope (schema version 1): event ID, type, session key, producer and replay IDs, timestamps, and the raw OpenF1 payload.

---

## 🔄 Changing the contract

After changing the envelope or a payload, regenerate the samples and **commit them with the change**:

```bash
python scripts/dev.py contracts
```

They're built from [`fixtures/openf1/11377/`](../fixtures/README.md). `producer_id`, `replay_id` and `ingested_at` are fixed values, so the files are byte-for-byte reproducible and a diff shows only real changes.

---

## 📄 Licence

The payloads are real OpenF1 data, so this folder is under **CC BY-NC-SA 4.0** (© [OpenF1](https://openf1.org)), not the project's MIT licence. See [fixtures/README.md](../fixtures/README.md#-source-and-licence).
