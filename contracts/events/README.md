# Event contract samples

One sample Kafka event per event type (schema version 1, spec §6.2), built from the real OpenF1 fixtures in `fixtures/openf1/11377/`.

- The producer builds events with `producer/app/events.py`. Its tests fail if these files no longer match what it builds.
- The backend validates events with `backend/app/schemas/events.py`. Its tests check that it accepts every file here.

Because both apps are tested against the same files, they can't drift apart. After changing the envelope or the payloads, regenerate the samples and commit them with the change:

```
python scripts/dev.py contracts
```

`producer_id`, `replay_id` and `ingested_at` are fixed values, so the files are reproducible.
