# Kafka topics

Three topics, which uses 3 of the 5 that Aiven's free tier allows (spec §6.1).

| Topic | Contents | Key | Partitions | Retention |
|---|---|---|---|---|
| `f1.telemetry.raw` | `car_data` events | `"{session_key}:{driver_number}"` | 2 | 3 days |
| `f1.session.reference` | session, driver, lap, stint, pit, race-control, weather and session-result events | `"{session_key}"` | 2 | 3 days |
| `f1.dlq` | events that failed validation or persistence, plus error headers | original key | 2 | 3 days |

Names can be changed with `KAFKA_TOPIC_TELEMETRY`, `KAFKA_TOPIC_REFERENCE` and `KAFKA_TOPIC_DLQ`. The producer and consumer check at startup that their topics exist, and stop with a clear message if one doesn't.

## Local (Docker Compose)

`python scripts/dev.py up` starts the broker and then runs the one-shot `kafka-init` container. It creates the topics with `--if-not-exists`, so running it again is safe. Automatic topic creation is switched off on the broker, as on Aiven.

To check the topics:

```
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:29092 --describe
```

## Aiven (cloud, Phase 9)

1. In the Aiven console, open the Kafka service and go to **Topics → Create topic**.
2. Create each topic above with **2 partitions** and a retention of **3 days** (259,200,000 ms).
3. Under **Users**, create a user for the producer (write access) and one for the consumer (read access) if the free tier allows. Otherwise use the default user, and note that in `docs/deployment.md`.
4. Download the project **CA certificate**. Put its contents in `KAFKA_SSL_CA_PEM`, and set `KAFKA_SECURITY_PROTOCOL=SASL_SSL` and `KAFKA_SASL_MECHANISM=SCRAM-SHA-256`.

**Power-off runbook.** Aiven powers a free service off after 24 hours without traffic, and topic data is lost (the configuration is kept). Before a demo: power the service on, check that the three topics exist (re-create them if needed), and check `/health` for the consumer. Data already in Supabase is unaffected. Never loop replays to keep Aiven awake (spec §6.7).
