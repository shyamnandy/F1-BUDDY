# Graph Report - F1-BUDDY  (2026-11-30)

## Corpus Check
- 96 files · ~212,275 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 10, .example 3, .ini 2)

## Summary
- 1114 nodes · 2135 edges · 69 communities (52 shown, 17 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 136 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1e01d949`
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
- with
- 9. Analytics engine (deterministic Python, numpy)
- 6. Kafka
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- apply_migrations
- json
- postgres
- test_consumer_worker.py
- kafka-init
- 7. Producer
- 8. Database
- 4. Architecture
- Broker and client configuration
- Kafka topics
- events/README.md
- main.py
- RunRepository
- test_normalizer.py
- test_replay_engine.py
- pytest
- test_kafka_producer.py
- backend-dev
- healthcheck
- api
- environment
- backend-integration
- postgres
- services
- run
- env
- jobs
- Challenges
- consumer_worker.py
- backend/app/main.py
- producer/app/main.py
- UUID
- ConsumerWorker
- logging
- Component Patterns
- Apple HIG UI Pattern Examples
- ConsumerStatusStore
- kafka-init
- CrashBeforeOffsetCommit
- Design System Specifications
- Modal
- Accessibility Requirements
- Animation Guidelines
- backend-integration
- Card

## God Nodes (most connected - your core abstractions)
1. `RunRepository` - 29 edges
2. `main()` - 25 edges
3. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
4. `Worker` - 23 edges
5. `Control` - 23 edges
6. `ConsumerWorker` - 19 edges
7. `ReplayEngine` - 19 edges
8. `RecordingPublisher` - 19 edges
9. `BatchProcessor` - 18 edges
10. `setup()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `15. Local development and CI` --references--> `up()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `down()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `migrate()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `test()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `backfill()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py

## Import Cycles
- None detected.

## Communities (69 total, 17 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.13
Nodes (15): Additional Resources, Apple HIG Designer, Best Practices Checklist, Core Design Principles, Default Behavior, Example Output Structure, External References, Local References (read these for detailed implementations) (+7 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.12
Nodes (17): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+9 more)

### Community 2 - "record_fixtures.py"
Cohesion: 0.10
Nodes (19): 15. Local development and CI, backfill(), command(), down(), infrastructure(), main(), migrate(), run() (+11 more)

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
Cohesion: 0.15
Nodes (5): Button, Input, List(), Spinner(), Textarea

### Community 7 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.05
Nodes (34): Backend, `GET /health`, Processes, Settings, Tests, The consumer (spec §6.4), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked (+26 more)

### Community 8 - "test_events.py"
Cohesion: 0.07
Nodes (27): pick_records(), write_samples(), build_event(), canonical_json(), Envelope, EventType, make_event_id(), test_committed_samples_match_what_the_producer_builds() (+19 more)

### Community 9 - "11. AI Race Engineer assistant"
Cohesion: 0.18
Nodes (11): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check (+3 more)

### Community 10 - "with"
Cohesion: 0.21
Nodes (14): steps, steps, producer-unit, steps, name, runs-on, steps, name (+6 more)

### Community 11 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 12 - "6. Kafka"
Cohesion: 0.22
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "apply_migrations"
Cohesion: 0.07
Nodes (29): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool() (+21 more)

### Community 19 - "json"
Cohesion: 0.06
Nodes (43): BatchProcessor, _has_placeholder(), Message, add_progress(), ensure_drivers(), ensure_sessions(), identity(), row_for() (+35 more)

### Community 20 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.06
Nodes (19): DatabaseUnavailable, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeKafkaMessage, FakeProcessor (+11 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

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

### Community 33 - "main.py"
Cohesion: 0.10
Nodes (7): Settings, main(), Control, Pacer, ReplayEngine, ReplayPlan, TokenBucket

### Community 34 - "RunRepository"
Cohesion: 0.07
Nodes (24): CommandQueue, Worker, ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, command_row() (+16 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.07
Nodes (24): Fetcher, query_time(), session_windows(), Source, fill_missing(), parse_timestamp(), quality_flags(), at() (+16 more)

### Community 36 - "test_replay_engine.py"
Cohesion: 0.10
Nodes (24): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_locked_out_source_pauses_with_the_reason_and_is_retried_on_resume() (+16 more)

### Community 37 - "pytest"
Cohesion: 0.07
Nodes (20): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, effective_speed(), _Stopped (+12 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.12
Nodes (17): client_config(), connection_config(), DeliveryFailed, KafkaPublisher, _log_error(), _log_throttle(), missing_topics(), FakeProducer (+9 more)

### Community 39 - "backend-dev"
Cohesion: 0.28
Nodes (9): environment, profiles, volumes, working_dir, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP, environment (+1 more)

### Community 40 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 41 - "api"
Cohesion: 0.25
Nodes (11): build, command, ports, restart, build, context, target, build (+3 more)

### Community 42 - "environment"
Cohesion: 0.24
Nodes (15): environment, environment, CONSUMER_ID, DATABASE_URL, FETCH_WINDOW_SECONDS, KAFKA_BOOTSTRAP_SERVERS, KAFKA_CONSUMER_GROUP, KAFKA_SECURITY_PROTOCOL (+7 more)

### Community 43 - "backend-integration"
Cohesion: 0.29
Nodes (8): env, DATABASE_URL, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP, producer-integration, env, name, runs-on

### Community 44 - "postgres"
Cohesion: 0.22
Nodes (10): services, image, options, ports, image, options, ports, services (+2 more)

### Community 45 - "services"
Cohesion: 0.17
Nodes (11): name, command, profiles, volumes, working_dir, restart, services, producer (+3 more)

### Community 46 - "run"
Cohesion: 0.25
Nodes (8): defaults, name, runs-on, run, backend-unit, defaults, defaults, working-directory

### Community 47 - "env"
Cohesion: 0.50
Nodes (4): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env

### Community 48 - "jobs"
Cohesion: 0.20
Nodes (9): jobs, render-image, name, on, pull_request, push, name, runs-on (+1 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "consumer_worker.py"
Cohesion: 0.19
Nodes (3): ConsumerSettings, main(), DeadLetterPublisher

### Community 51 - "backend/app/main.py"
Cohesion: 0.18
Nodes (3): _age(), health(), create_app()

### Community 53 - "UUID"
Cohesion: 0.36
Nodes (9): consumer_config(), committed(), count(), drain(), make_worker(), publish(), test_a_crash_between_db_commit_and_offset_commit_reprocesses_without_duplicates(), test_a_malformed_message_goes_to_the_dlq_with_its_error_headers() (+1 more)

### Community 55 - "logging"
Cohesion: 0.24
Nodes (3): configure_logging(), JsonFormatter, JsonFormatter

### Community 56 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 61 - "Design System Specifications"
Cohesion: 0.40
Nodes (5): Border Radius (Concentric Design), Color System, Design System Specifications, Spacing System, Typography System

### Community 63 - "Accessibility Requirements"
Cohesion: 0.50
Nodes (4): Accessibility Requirements, Color Contrast, Motion, Semantic HTML

### Community 64 - "Animation Guidelines"
Cohesion: 0.50
Nodes (4): Animation Guidelines, Duration Scale, Interaction Feedback, Timing Functions

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `record_fixtures.py`, `3. OpenF1 data on the MVP session: what the code must handle`, `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `6. Kafka`, `7. Producer`, `8. Database`, `4. Architecture`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `15. Local development and CI` connect `record_fixtures.py` to `MASTER PROJECT EXECUTION PROMPT — v2`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `record_fixtures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09634146341463415 - nodes in this community are weakly interconnected._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._