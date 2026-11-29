# Graph Report - F1-BUDDY  (2026-11-30)

## Corpus Check
- 148 files · ~234,444 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 1640 nodes · 3490 edges · 104 communities (82 shown, 22 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 177 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2090704e`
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
- README.md
- test_events.py
- 11. AI Race Engineer assistant
- with
- 9. Analytics engine (deterministic Python, numpy)
- schemas/analytics.py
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
- test_api_analytics.py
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
- logging
- backend/app/main.py
- test_comparison.py
- test_consumer_kafka.py
- ConsumerWorker
- producer/app/main.py
- dev.py
- Apple HIG UI Pattern Examples
- Overview.test.tsx
- kafka-init
- test_api_reads.py
- app/events.py
- Modal
- Worker
- json
- backend-integration
- api.py
- message_handler.py
- compilerOptions
- reads.py
- Backend
- controllers/analytics.py
- errors.py
- healthcheck
- queries.ts
- lttb_indices
- integration/conftest.py
- replay_engine.py
- tests/conftest.py
- test_health.py
- pytest
- sessions.py
- setup.ts
- replay.py
- scripts
- api-fixtures.ts
- TokenBucket
- StartArgs
- 3. OpenF1 data on the MVP session: what the code must handle
- postgres
- Verification notes
- Pacer
- Producer
- Modal & Dialog Patterns
- Page Layout Patterns
- Data Display Patterns
- Platform-Specific Adaptations
- Loading States
- Navigation Patterns

## God Nodes (most connected - your core abstractions)
1. `RunRepository` - 29 edges
2. `main()` - 25 edges
3. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
4. `BatchProcessor` - 24 edges
5. `RacePeriod` - 23 edges
6. `Control` - 23 edges
7. `compare()` - 21 edges
8. `Worker` - 21 edges
9. `lap_report()` - 20 edges
10. `ReplayEngine` - 19 edges

## Surprising Connections (you probably didn't know these)
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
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

## Communities (104 total, 22 thin omitted)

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
Cohesion: 0.18
Nodes (11): Apple HIG Design Reference Guide, Complete Component Examples, Empty State, Empty States & Error Handling, Error State, Form Design Patterns, Login Form, Profile Card Component (+3 more)

### Community 4 - "files"
Cohesion: 0.05
Nodes (38): car_data, query, rows, query, rows, drivers, laps, window_end_exclusive (+30 more)

### Community 5 - "apple-hig-designer/README.md"
Cohesion: 0.08
Nodes (22): 📸 Basic effect demonstration:, 🚀 使用方法, 🎨 功能特性, 📚 参考资源, 📸 基础效果展示：, 📦 安装方法, 📁 文件结构, 方法一：用户级安装（推荐） (+14 more)

### Community 6 - "components.jsx"
Cohesion: 0.13
Nodes (6): Button, Card(), Input, List(), Spinner(), Textarea

### Community 7 - "README.md"
Cohesion: 0.17
Nodes (8): Checks, Frontend, Pages, Run it, Data source, F1 Telemetry Intelligence Platform, Layout, Local development

### Community 8 - "test_events.py"
Cohesion: 0.17
Nodes (18): make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes(), test_event_id_does_not_depend_on_key_order(), test_event_id_follows_the_spec_definition(), test_event_id_includes_the_event_type(), test_event_serialises_to_plain_json() (+10 more)

### Community 9 - "11. AI Race Engineer assistant"
Cohesion: 0.18
Nodes (11): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check (+3 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 12 - "schemas/analytics.py"
Cohesion: 0.17
Nodes (19): ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency, DriverPace (+11 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "apply_migrations"
Cohesion: 0.16
Nodes (14): apply_migrations(), main(), migration_files(), recorded_versions(), test_already_applied_migrations_are_skipped(), test_applies_pending_migrations_in_numeric_order_and_records_them(), test_failed_migration_is_rolled_back_and_not_recorded(), test_files_that_are_not_numbered_sql_are_ignored() (+6 more)

### Community 19 - "json"
Cohesion: 0.08
Nodes (25): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), row_for(), TableSpec, write() (+17 more)

### Community 20 - "package.json"
Cohesion: 0.08
Nodes (35): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+27 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.08
Nodes (15): DeliveryFailed, FakeConsumer, FakeDeadLetters, FakeKafkaMessage, FakeStatus, make(), test_a_database_that_stays_down_stops_the_worker_without_committing(), test_an_unconfirmed_dead_letter_keeps_the_offsets_where_they_were() (+7 more)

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
Cohesion: 0.19
Nodes (3): Control, ReplayEngine, ReplayPlan

### Community 34 - "RunRepository"
Cohesion: 0.05
Nodes (46): CommandQueue, ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, car_rows(), FixtureFetcher (+38 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.07
Nodes (24): Fetcher, query_time(), session_windows(), Source, fill_missing(), parse_timestamp(), quality_flags(), at() (+16 more)

### Community 36 - "test_api_analytics.py"
Cohesion: 0.20
Nodes (11): client(), get(), test_clean_only_returns_just_the_clean_laps(), test_comparisons_that_cannot_be_made_say_why(), test_every_lap_carries_its_classification(), test_fastest_clean_picks_each_drivers_best_clean_lap(), test_lap_analysis_measures_one_lap(), test_lap_analysis_reports_the_stints_clean_lap_trend() (+3 more)

### Community 37 - "test_openf1_client.py"
Cohesion: 0.09
Nodes (18): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, FakeTime, make_client() (+10 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.09
Nodes (25): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka (+17 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.23
Nodes (19): BatchProcessor, car_events(), event(), load(), messages(), reference_events(), seeded(), seeded() (+11 more)

### Community 41 - "api"
Cohesion: 0.29
Nodes (10): build, build, context, target, build, build, command, build (+2 more)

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
Cohesion: 0.15
Nodes (12): command, ports, restart, name, profiles, volumes, working_dir, services (+4 more)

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

### Community 51 - "backend/app/main.py"
Cohesion: 0.15
Nodes (3): _age(), health(), create_app()

### Community 52 - "test_comparison.py"
Cohesion: 0.06
Nodes (55): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapClass, LapRow, _overlaps() (+47 more)

### Community 53 - "test_consumer_kafka.py"
Cohesion: 0.13
Nodes (14): ConsumerSettings, consumer_config(), main(), DeadLetterPublisher, ConsumerStatusStore, committed(), count(), CrashBeforeOffsetCommit (+6 more)

### Community 55 - "producer/app/main.py"
Cohesion: 0.22
Nodes (3): Settings, JsonFormatter, main()

### Community 56 - "dev.py"
Cohesion: 0.33
Nodes (11): 15. Local development and CI, backfill(), command(), down(), infrastructure(), main(), migrate(), run() (+3 more)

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

### Community 61 - "app/events.py"
Cohesion: 0.16
Nodes (5): build_event(), canonical_json(), Envelope, EventType, test_payload_can_be_the_normalised_record_while_the_id_hashes_the_raw_one()

### Community 64 - "json"
Cohesion: 0.24
Nodes (4): pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.21
Nodes (14): CheckpointState, ConsumerState, Driver, Lap, ProducerState, ProgressTotals, ReplayStatus, RunState (+6 more)

### Community 68 - "message_handler.py"
Cohesion: 0.13
Nodes (5): DatabaseUnavailable, BatchResult, DeadLetter, Message, FakeProcessor

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "reads.py"
Cohesion: 0.31
Nodes (8): drivers(), lap_window(), list_sessions(), replay_status(), _rows(), session_detail(), session_exists(), telemetry()

### Community 71 - "Backend"
Cohesion: 0.20
Nodes (8): Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests, The consumer (spec §6.4), start-render.sh script

### Community 72 - "controllers/analytics.py"
Cohesion: 0.30
Nodes (7): _context(), driver_comparison(), lap_analysis(), race_events_endpoint(), ApiError, invalid(), not_found()

### Community 73 - "errors.py"
Cohesion: 0.22
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "queries.ts"
Cohesion: 0.29
Nodes (9): Driver, Health, Lap, ReplayStatus, SessionList, SessionSummary, Telemetry, TelemetryPoint (+1 more)

### Community 76 - "lttb_indices"
Cohesion: 0.16
Nodes (8): lttb_indices(), get_telemetry(), _without_placeholders(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "integration/conftest.py"
Cohesion: 0.17
Nodes (5): empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool()

### Community 78 - "replay_engine.py"
Cohesion: 0.19
Nodes (3): effective_speed(), _Stopped, test_requested_speed_is_clamped_to_the_publish_cap()

### Community 79 - "tests/conftest.py"
Cohesion: 0.27
Nodes (5): database_url(), kafka_bootstrap(), kafka_topics(), pool(), _required_env()

### Community 80 - "test_health.py"
Cohesion: 0.33
Nodes (5): get_health(), test_a_heartbeat_older_than_30_seconds_means_offline(), test_an_unreachable_database_returns_503(), test_fresh_heartbeats_mark_both_workers_alive(), test_missing_workers_are_reported_but_health_stays_200()

### Community 81 - "pytest"
Cohesion: 0.05
Nodes (67): _clean_floats(), compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary() (+59 more)

### Community 82 - "sessions.py"
Cohesion: 0.27
Nodes (6): get_drivers(), get_laps(), get_session(), list_sessions(), ClassifiedLap, load_context()

### Community 83 - "setup.ts"
Cohesion: 0.25
Nodes (4): @testing-library/jest-dom@8.0.0, @testing-library/react@16.3.3, @testing-library/jest-dom, @testing-library/react

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "api-fixtures.ts"
Cohesion: 0.29
Nodes (6): drivers, health, laps, replayStatus, sessions, telemetry

### Community 89 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.20
Nodes (10): 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit, 3.7 Race control, 3.8 Weather (+2 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 93 - "Verification notes"
Cohesion: 0.22
Nodes (9): 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures, 6. Spec changes from this phase, 7. Still to verify, 8. Render fit test (Phase 3, 2026-11-29), 9. Turn-number check (Phase 5, 2026-11-30) (+1 more)

### Community 95 - "Producer"
Cohesion: 0.33
Nodes (5): How a replay works, Modes, Producer, Settings, Tests

### Community 96 - "Modal & Dialog Patterns"
Cohesion: 0.67
Nodes (3): Alert Dialog, Bottom Sheet, Modal & Dialog Patterns

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "Data Display Patterns"
Cohesion: 0.67
Nodes (3): Data Display Patterns, Data Table, List View

### Community 99 - "Platform-Specific Adaptations"
Cohesion: 0.67
Nodes (3): iOS Adaptations, macOS Adaptations, Platform-Specific Adaptations

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "Navigation Patterns"
Cohesion: 0.67
Nodes (3): Navigation Patterns, Tab Bar (iOS Style), Top Navigation Bar

## Knowledge Gaps
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `test_kafka_producer.py`, `README.md`, `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `7. Producer`, `dev.py`, `4. Architecture`, `8. Database`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
- **Why does `15. Local development and CI` connect `dev.py` to `MASTER PROJECT EXECUTION PROMPT — v2`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `11. AI Race Engineer assistant` connect `11. AI Race Engineer assistant` to `MASTER PROJECT EXECUTION PROMPT — v2`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `record_fixtures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._