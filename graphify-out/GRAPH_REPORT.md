# Graph Report - F1-BUDDY  (2026-11-30)

## Corpus Check
- 125 files · ~218,972 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 1379 nodes · 2657 edges · 93 communities (75 shown, 18 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 145 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2d4c6ccd`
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
- package.json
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
- test_openf1_client.py
- test_kafka_producer.py
- backend-dev
- psycopg
- api
- environment
- backend-integration
- postgres
- services
- run
- Overview.tsx
- jobs
- Challenges
- consumer_worker.py
- backend/app/main.py
- test_consumer_kafka.py
- ConsumerWorker
- producer/app/main.py
- Component Patterns
- Apple HIG UI Pattern Examples
- Overview.test.tsx
- kafka-init
- test_api_reads.py
- Design System Specifications
- Modal
- Accessibility Requirements
- Animation Guidelines
- backend-integration
- api.py
- message_handler.py
- compilerOptions
- reads.py
- SourceUnavailable
- telemetry.py
- errors.py
- RateLimiter
- queries.ts
- lttb_indices
- integration/conftest.py
- replay_engine.py
- tests/conftest.py
- test_health.py
- pytest
- not_found
- setup.ts
- replay.py
- scripts
- api-fixtures.ts
- TokenBucket
- StartArgs
- api
- Additional Resources

## God Nodes (most connected - your core abstractions)
1. `RunRepository` - 29 edges
2. `main()` - 25 edges
3. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
4. `Control` - 23 edges
5. `BatchProcessor` - 22 edges
6. `Worker` - 21 edges
7. `ConsumerWorker` - 19 edges
8. `ReplayEngine` - 19 edges
9. `RecordingPublisher` - 19 edges
10. `apply_migrations()` - 17 edges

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

## Communities (93 total, 18 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.17
Nodes (12): Apple HIG Designer, Best Practices Checklist, Core Design Principles, Default Behavior, Example Output Structure, Output Format, Rendering Modes, SF Symbols Integration (+4 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.12
Nodes (17): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+9 more)

### Community 2 - "record_fixtures.py"
Cohesion: 0.09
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
Cohesion: 0.13
Nodes (6): Button, Card(), Input, List(), Spinner(), Textarea

### Community 7 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.04
Nodes (38): Backend, `GET /health`, Processes, Settings, Tests, The consumer (spec §6.4), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked (+30 more)

### Community 8 - "test_events.py"
Cohesion: 0.07
Nodes (27): pick_records(), write_samples(), build_event(), canonical_json(), Envelope, EventType, make_event_id(), test_committed_samples_match_what_the_producer_builds() (+19 more)

### Community 9 - "11. AI Race Engineer assistant"
Cohesion: 0.18
Nodes (11): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check (+3 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 12 - "6. Kafka"
Cohesion: 0.22
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 17 - "environment"
Cohesion: 0.06
Nodes (34): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+26 more)

### Community 18 - "apply_migrations"
Cohesion: 0.24
Nodes (9): apply_migrations(), main(), migration_files(), recorded_versions(), test_already_applied_migrations_are_skipped(), test_applies_pending_migrations_in_numeric_order_and_records_them(), test_failed_migration_is_rolled_back_and_not_recorded(), test_files_that_are_not_numbered_sql_are_ignored() (+1 more)

### Community 19 - "json"
Cohesion: 0.08
Nodes (25): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), row_for(), TableSpec, write() (+17 more)

### Community 20 - "package.json"
Cohesion: 0.08
Nodes (35): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+27 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.07
Nodes (16): DatabaseUnavailable, DeliveryFailed, FakeConsumer, FakeDeadLetters, FakeKafkaMessage, FakeStatus, make(), test_a_database_that_stays_down_stops_the_worker_without_committing() (+8 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, depends_on, kafka, postgres, condition, depends_on, condition, required (+4 more)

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
Cohesion: 0.14
Nodes (4): Control, Pacer, ReplayEngine, ReplayPlan

### Community 34 - "RunRepository"
Cohesion: 0.06
Nodes (34): Command, CommandQueue, Worker, ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository (+26 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.07
Nodes (24): Fetcher, query_time(), session_windows(), Source, fill_missing(), parse_timestamp(), quality_flags(), at() (+16 more)

### Community 36 - "test_replay_engine.py"
Cohesion: 0.13
Nodes (12): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_restarted_run_continues_after_its_checkpoint() (+4 more)

### Community 37 - "test_openf1_client.py"
Cohesion: 0.31
Nodes (8): make_client(), test_404_means_no_results(), test_429_is_retried_after_the_retry_after_delay(), test_gives_up_after_the_last_attempt(), test_locked_out_source_is_reported_at_once_without_retrying(), test_other_client_errors_fail_without_retrying(), test_returns_records_and_sends_filters_with_operators(), test_server_errors_and_timeouts_are_retried_with_growing_backoff()

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.12
Nodes (17): client_config(), connection_config(), DeliveryFailed, KafkaPublisher, _log_error(), _log_throttle(), missing_topics(), FakeProducer (+9 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.27
Nodes (18): BatchProcessor, car_events(), event(), load(), messages(), reference_events(), seeded(), test_placeholder_values_reach_the_chart_as_missing() (+10 more)

### Community 41 - "api"
Cohesion: 0.29
Nodes (10): build, build, context, target, build, command, restart, build (+2 more)

### Community 42 - "environment"
Cohesion: 0.22
Nodes (15): environment, environment, CONSUMER_ID, CORS_ORIGINS, FETCH_WINDOW_SECONDS, KAFKA_BOOTSTRAP_SERVERS, KAFKA_CONSUMER_GROUP, KAFKA_SECURITY_PROTOCOL (+7 more)

### Community 43 - "backend-integration"
Cohesion: 0.25
Nodes (9): env, DATABASE_URL, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP, producer-integration, defaults, env, name (+1 more)

### Community 44 - "postgres"
Cohesion: 0.15
Nodes (14): services, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, image, options, ports, env (+6 more)

### Community 45 - "services"
Cohesion: 0.22
Nodes (8): name, profiles, volumes, working_dir, services, producer-dev, volumes, pgdata

### Community 46 - "run"
Cohesion: 0.18
Nodes (11): defaults, name, runs-on, run, defaults, name, runs-on, backend-unit (+3 more)

### Community 47 - "Overview.tsx"
Cohesion: 0.18
Nodes (19): ApiError, apiGet(), Params, PipelineStatus(), Row(), Tone, SpeedChart(), useDrivers() (+11 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "consumer_worker.py"
Cohesion: 0.16
Nodes (4): ConsumerSettings, main(), configure_logging(), JsonFormatter

### Community 51 - "backend/app/main.py"
Cohesion: 0.13
Nodes (3): _age(), health(), create_app()

### Community 53 - "test_consumer_kafka.py"
Cohesion: 0.14
Nodes (11): consumer_config(), ConsumerStatusStore, committed(), count(), CrashBeforeOffsetCommit, drain(), make_worker(), publish() (+3 more)

### Community 55 - "producer/app/main.py"
Cohesion: 0.17
Nodes (4): Settings, JsonFormatter, main(), OpenF1Client

### Community 56 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "Overview.test.tsx"
Cohesion: 0.12
Nodes (18): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, App() (+10 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "test_api_reads.py"
Cohesion: 0.12
Nodes (10): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_replay_status_brings_producer_consumer_and_progress_together(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404() (+2 more)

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

### Community 66 - "api.py"
Cohesion: 0.20
Nodes (14): CheckpointState, ConsumerState, Driver, Lap, ProducerState, ProgressTotals, ReplayStatus, RunState (+6 more)

### Community 68 - "message_handler.py"
Cohesion: 0.18
Nodes (4): DeadLetterPublisher, BatchResult, DeadLetter, FakeProcessor

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "reads.py"
Cohesion: 0.33
Nodes (8): drivers(), lap_window(), laps(), list_sessions(), replay_status(), _rows(), session_detail(), telemetry()

### Community 71 - "SourceUnavailable"
Cohesion: 0.15
Nodes (6): _detail(), FetchFailed, _seconds(), SourceUnavailable, test_a_locked_out_source_pauses_with_the_reason_and_is_retried_on_resume(), car_window()

### Community 72 - "telemetry.py"
Cohesion: 0.21
Nodes (4): get_telemetry(), _without_placeholders(), ApiError, invalid()

### Community 73 - "errors.py"
Cohesion: 0.22
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 74 - "RateLimiter"
Cohesion: 0.18
Nodes (4): RateLimiter, FakeTime, test_limiter_holds_the_26th_request_until_a_minute_after_the_first(), test_limiter_spaces_requests_at_two_per_second()

### Community 75 - "queries.ts"
Cohesion: 0.29
Nodes (9): Driver, Health, Lap, ReplayStatus, SessionList, SessionSummary, Telemetry, TelemetryPoint (+1 more)

### Community 76 - "lttb_indices"
Cohesion: 0.29
Nodes (6): lttb_indices(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "integration/conftest.py"
Cohesion: 0.29
Nodes (5): empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool()

### Community 78 - "replay_engine.py"
Cohesion: 0.22
Nodes (3): effective_speed(), _Stopped, test_requested_speed_is_clamped_to_the_publish_cap()

### Community 79 - "tests/conftest.py"
Cohesion: 0.31
Nodes (5): database_url(), kafka_bootstrap(), kafka_topics(), pool(), _required_env()

### Community 80 - "test_health.py"
Cohesion: 0.33
Nodes (5): get_health(), test_a_heartbeat_older_than_30_seconds_means_offline(), test_an_unreachable_database_returns_503(), test_fresh_heartbeats_mark_both_workers_alive(), test_missing_workers_are_reported_but_health_stays_200()

### Community 81 - "pytest"
Cohesion: 0.31
Nodes (5): insert_run(), migrated_database(), test_migrations_create_every_mvp_table(), test_only_one_producer_run_can_be_active(), test_telemetry_needs_its_session_driver_row()

### Community 82 - "not_found"
Cohesion: 0.46
Nodes (6): get_drivers(), get_laps(), get_session(), list_sessions(), session_exists(), not_found()

### Community 83 - "setup.ts"
Cohesion: 0.25
Nodes (4): @testing-library/jest-dom@8.0.0, @testing-library/react@16.3.3, @testing-library/jest-dom, @testing-library/react

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "api-fixtures.ts"
Cohesion: 0.29
Nodes (6): drivers, health, laps, replayStatus, sessions, telemetry

### Community 89 - "api"
Cohesion: 0.50
Nodes (4): command, ports, restart, api

### Community 90 - "Additional Resources"
Cohesion: 0.67
Nodes (3): Additional Resources, External References, Local References (read these for detailed implementations)

## Knowledge Gaps
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `record_fixtures.py`, `3. OpenF1 data on the MVP session: what the code must handle`, `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `6. Kafka`, `7. Producer`, `8. Database`, `4. Architecture`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `15. Local development and CI` connect `record_fixtures.py` to `MASTER PROJECT EXECUTION PROMPT — v2`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `record_fixtures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09291521486643438 - nodes in this community are weakly interconnected._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._
- **Should `apple-hig-designer/README.md` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._