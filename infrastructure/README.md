# 🧱 Infrastructure

> **The Kafka layer, written down.** Which topics exist, how they're keyed, and how the broker and clients are tuned, both on the local Docker broker and on Aiven's free tier, where the whole stack has to fit inside 5 topics and a 512 MB container.

---

## 📁 What's here

| File | Read it for |
|---|---|
| 📨 [`kafka/topics.md`](kafka/topics.md) | The three topics, their keys, partitions and retention; creating them locally and on Aiven; the **power-off runbook** |
| ⚙️ [`kafka/broker-config.md`](kafka/broker-config.md) | The local KRaft broker's listeners, and every producer/consumer client setting with the reason for it |

The local broker itself is defined in [`docker-compose.yml`](../docker-compose.yml); the cloud steps are in [`docs/deployment.md`](../docs/deployment.md).

---

## 📨 The topics

```
  📡 producer ──┬──→  f1.telemetry.raw       key "{session}:{driver}"   🏎️ car_data samples
                └──→  f1.session.reference   key "{session}"            🗓️ session, laps, stints, pit, race control, weather, result
                                                                           ↓
                                                                      ⚙️ consumer ──✗──→ f1.dlq ☠️  (failed events + error headers)
```

| Topic | Partitions | Retention |
|---|---:|---|
| `f1.telemetry.raw` | 2 | 3 days |
| `f1.session.reference` | 2 | 3 days |
| `f1.dlq` | 2 | 3 days |

🔑 **Keyed by driver**, so each car's samples stay in order within a partition. 3 of Aiven's 5 free topics are used.

---

## 🏠 Local vs ☁️ Cloud

| | 🏠 Local (Docker Compose) | ☁️ Cloud (Aiven free) |
|---|---|---|
| Broker | `apache/kafka:4.4.0`, single KRaft node, no ZooKeeper | Managed, ~250 KiB/s |
| Security | PLAINTEXT, bound to `127.0.0.1` only | SASL_SSL + SCRAM-SHA-256, CA cert in `KAFKA_SSL_CA_PEM` |
| Topics | Created by the one-shot `kafka-init` container (`--if-not-exists`) | Created in the Aiven console |
| Auto-create | Off | Off |
| Catch | | 💤 Powers off after 24 h idle and **loses topic data** |

Both the producer and consumer check at startup that their topics exist, and stop with a clear message pointing here if one doesn't.

---

## 🎛️ Client tuning, in one line each

| | Setting | Why |
|---|---|---|
| 📡 | `acks=all`, `enable.idempotence=true` | No lost or duplicated publishes |
| 📡 | `compression.type=zstd`, `linger.ms` 50–100 | Fit Aiven's ~250 KiB/s |
| 📡 | `queue.buffering.max.messages=10000` | The default (~100k) would eat the 512 MB Render box |
| ⚙️ | `enable.auto.commit=false` | Offsets are committed **only after** the database commit |
| ⚙️ | `queued.max.messages.kbytes=8192`, `fetch.max.bytes=1 MiB` | Bounded memory next to two other processes |

---

## 🚨 Before a demo

Aiven powers a free service off after 24 h without traffic. **Power it on → check the three topics exist (re-create if needed) → check `/health` for the consumer.** Data already in Supabase is unaffected. Never loop replays just to keep it awake.
