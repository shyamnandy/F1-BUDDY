# Broker and client configuration

## Local broker (`docker-compose.yml`)

- Image `apache/kafka:4.4.0`: a single node in KRaft mode (no ZooKeeper), running as both broker and controller.
- Listeners:

  | Listener | Address | Used by |
  |---|---|---|
  | `INTERNAL` | `kafka:29092` | containers on the Compose network |
  | `EXTERNAL` | `localhost:9092`, published on `127.0.0.1` only | tools on the host |
  | `CONTROLLER` | port 9093, internal | KRaft only |

- All listeners are PLAINTEXT, local only. The cloud uses `SASL_SSL` with SCRAM-SHA-256 (spec §6.6).
- `auto.create.topics.enable=false`. Topics come from `kafka-init` (see `topics.md`).
- Internal topics use a replication factor of 1 (single node). The heap is capped at 512 MB.
- The health check asks the broker for its API versions. A running container is not necessarily ready to accept requests.

## Client settings (Phases 2 and 3)

Memory is tight on Render's free tier (512 MB shared by three processes), so librdkafka's queues are capped.

**Producer** (`confluent-kafka`, a release built on librdkafka ≥ 2.6.1):

| Setting | Value | Why |
|---|---|---|
| `acks` | `all` | |
| `enable.idempotence` | `true` | |
| `compression.type` | `zstd` | Fall back to `lz4` if the broker rejects it |
| `linger.ms` | 50–100 | |
| `delivery.timeout.ms` | about 120000 | Bounded |
| `queue.buffering.max.messages` | 10000 | The default allows about 100,000 |

Publishing is capped at `MAX_PUBLISH_MSGS_PER_S` (default 250). A full 22-car grid at 1× is about 82 messages/s.

**Consumer:**

| Setting | Value |
|---|---|
| `group.id` | `f1-telemetry-consumer` |
| `enable.auto.commit` | `false` |
| `auto.offset.reset` | `earliest` |
| `queued.max.messages.kbytes` | 8192 |
| `fetch.max.bytes` | 1048576 |

Offsets are committed only after the database commit (spec §6.4).
