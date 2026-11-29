# Graph Report - F1-BUDDY  (2026-11-29)

## Corpus Check
- 55 files · ~196,303 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .example 3, .ini 2)

## Summary
- 525 nodes · 692 edges · 33 communities (24 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `085913fc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Apple HIG Designer
- MASTER PROJECT EXECUTION PROMPT — v2
- record_fixtures.py
- Apple HIG Design Reference Guide
- files
- apple-hig-designer/README.md
- components.jsx
- 3. OpenF1 data on the MVP session: what the code must handle
- test_events.py
- 11. AI Race Engineer assistant
- backend-integration
- 9. Analytics engine (deterministic Python, numpy)
- 6. Kafka
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- apply_migrations
- schemas/events.py
- postgres
- dev.py
- kafka-init
- 7. Producer
- 8. Database
- 4. Architecture
- Broker and client configuration
- Kafka topics
- events/README.md

## God Nodes (most connected - your core abstractions)
1. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
2. `environment` - 15 edges
3. `make_event_id()` - 15 edges
4. `apply_migrations()` - 13 edges
5. `Apple HIG Design Reference Guide` - 12 edges
6. `build_event()` - 11 edges
7. `build()` - 11 edges
8. `11. AI Race Engineer assistant` - 11 edges
9. `Apple HIG Designer` - 11 edges
10. `Payload` - 10 edges

## Surprising Connections (you probably didn't know these)
- `15. Local development and CI` --references--> `run()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `up()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `down()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `migrate()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `test()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py

## Import Cycles
- None detected.

## Communities (33 total, 9 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.05
Nodes (38): Accessibility Requirements, Additional Resources, Alerts, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Border Radius (Concentric Design), Buttons (+30 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.12
Nodes (17): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+9 more)

### Community 2 - "record_fixtures.py"
Cohesion: 0.12
Nodes (8): fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable, write_json()

### Community 3 - "Apple HIG Design Reference Guide"
Cohesion: 0.07
Nodes (29): Alert Dialog, Apple HIG Design Reference Guide, Bottom Sheet, Complete Component Examples, Content Section with Cards, Data Display Patterns, Data Table, Empty State (+21 more)

### Community 4 - "files"
Cohesion: 0.05
Nodes (38): car_data, query, rows, query, rows, drivers, laps, window_end_exclusive (+30 more)

### Community 5 - "apple-hig-designer/README.md"
Cohesion: 0.08
Nodes (22): 📸 Basic effect demonstration:, 🚀 使用方法, 🎨 功能特性, 📚 参考资源, 📸 基础效果展示：, 📦 安装方法, 📁 文件结构, 方法一：用户级安装（推荐） (+14 more)

### Community 6 - "components.jsx"
Cohesion: 0.07
Nodes (13): Button, Card(), Input, List(), Modal(), Spinner(), Textarea, Apple HIG UI Pattern Examples (+5 more)

### Community 7 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.08
Nodes (21): 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit (+13 more)

### Community 8 - "test_events.py"
Cohesion: 0.08
Nodes (26): pick_records(), write_samples(), build_event(), canonical_json(), Envelope, EventType, make_event_id(), test_committed_samples_match_what_the_producer_builds() (+18 more)

### Community 9 - "11. AI Race Engineer assistant"
Cohesion: 0.18
Nodes (11): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check (+3 more)

### Community 10 - "backend-integration"
Cohesion: 0.06
Nodes (41): defaults, env, name, runs-on, services, steps, defaults, name (+33 more)

### Community 11 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 12 - "6. Kafka"
Cohesion: 0.25
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 17 - "environment"
Cohesion: 0.05
Nodes (39): build, environment, profiles, volumes, working_dir, context, target, DATABASE_URL (+31 more)

### Community 18 - "apply_migrations"
Cohesion: 0.13
Nodes (15): apply_migrations(), main(), migration_files(), empty_database(), recorded_versions(), test_already_applied_migrations_are_skipped(), test_applies_pending_migrations_in_numeric_order_and_records_them(), test_failed_migration_is_rolled_back_and_not_recorded() (+7 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.12
Nodes (17): CarDataPayload, DriverPayload, Event, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload (+9 more)

### Community 20 - "postgres"
Cohesion: 0.15
Nodes (16): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, start_period, test, timeout (+8 more)

### Community 21 - "dev.py"
Cohesion: 0.44
Nodes (8): 15. Local development and CI, down(), main(), migrate(), run(), test(), tool(), up()

### Community 22 - "kafka-init"
Cohesion: 0.22
Nodes (9): kafka, TOPICS, condition, depends_on, entrypoint, environment, image, restart (+1 more)

### Community 23 - "7. Producer"
Cohesion: 0.40
Nodes (5): 7.1 Replay workflow, 7.2 Run statuses, 7.3 Control through the database, 7.4 Three positions, never conflated, 7. Producer

### Community 24 - "8. Database"
Cohesion: 0.40
Nodes (5): 8.1 Access and migrations, 8.2 Tables (MVP), 8.3 Storage budget, 8.4 Query rules, 8. Database

### Community 25 - "4. Architecture"
Cohesion: 0.50
Nodes (4): 4.1 Data flow, 4.2 Responsibilities, 4.3 Runtime modes, 4. Architecture

### Community 26 - "Broker and client configuration"
Cohesion: 0.50
Nodes (3): Broker and client configuration, Client settings (Phases 2 and 3), Local broker (`docker-compose.yml`)

### Community 27 - "Kafka topics"
Cohesion: 0.50
Nodes (3): Aiven (cloud, Phase 9), Kafka topics, Local (Docker Compose)

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `3. OpenF1 data on the MVP session: what the code must handle`, `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `6. Kafka`, `dev.py`, `7. Producer`, `8. Database`, `4. Architecture`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
- **Why does `15. Local development and CI` connect `dev.py` to `MASTER PROJECT EXECUTION PROMPT — v2`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `record_fixtures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._