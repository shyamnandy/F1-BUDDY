# Graph Report - F1-BUDDY  (2026-11-30)

## Corpus Check
- 170 files · ~247,376 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 1917 nodes · 4241 edges · 116 communities (95 shown, 21 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 207 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `865bfa60`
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
- schemas/analytics.py
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- apply_migrations
- ingest.py
- package.json
- test_consumer_worker.py
- kafka-init
- 7. Producer
- 8. Database
- 4. Architecture
- Broker and client configuration
- Kafka topics
- events/README.md
- producer/app/main.py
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
- test_anomaly_detector.py
- backend/app/main.py
- test_comparison.py
- test_consumer_kafka.py
- consumer_worker.py
- test_anomaly_methods.py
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
- RateLimiter
- compilerOptions
- reads.py
- Backend
- not_found
- errors.py
- healthcheck
- queries.ts
- lttb_indices
- test_replay_engine.py
- tests/conftest.py
- numpy
- test_distance.py
- sessions.py
- setup.ts
- replay.py
- scripts
- api-fixtures.ts
- TokenBucket
- StartArgs
- auth/admin.py
- test_control_plane.py
- postgres
- test_api_anomalies.py
- detector.py
- corners.py
- comparison.py
- Page Layout Patterns
- test_auth.py
- analytics_service.py
- Loading States
- synthetic_race.py
- uuid
- passwords.py
- test_event_contracts.py
- schemas/events.py
- controllers/anomalies.py
- Component Patterns
- 6. Kafka
- Design System Specifications
- SF Symbols Integration
- Form Design Patterns

## God Nodes (most connected - your core abstractions)
1. `RunRepository` - 29 edges
2. `BatchProcessor` - 26 edges
3. `RacePeriod` - 26 edges
4. `main()` - 25 edges
5. `detect_driver()` - 24 edges
6. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
7. `Control` - 23 edges
8. `Worker` - 21 edges
9. `compare()` - 21 edges
10. `_row()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `10. Anomaly detection on the full race (Phase 6, 2026-11-30)` --references--> `race_situation()`  [INFERRED]
  docs/verification-notes.md → backend/app/anomaly_detection/detector.py
- `15. Local development and CI` --references--> `up()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `down()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py
- `15. Local development and CI` --references--> `migrate()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → scripts/dev.py

## Import Cycles
- None detected.

## Communities (116 total, 21 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.11
Nodes (19): Accessibility Requirements, Additional Resources, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Color Contrast, Core Design Principles, Default Behavior (+11 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.12
Nodes (17): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+9 more)

### Community 2 - "record_fixtures.py"
Cohesion: 0.08
Nodes (9): FakeKafkaMessage, fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable (+1 more)

### Community 3 - "Apple HIG Design Reference Guide"
Cohesion: 0.10
Nodes (20): Alert Dialog, Apple HIG Design Reference Guide, Bottom Sheet, Complete Component Examples, Data Display Patterns, Data Table, Empty State, Empty States & Error Handling (+12 more)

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
Cohesion: 0.05
Nodes (34): 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit (+26 more)

### Community 8 - "test_events.py"
Cohesion: 0.17
Nodes (18): make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes(), test_event_id_does_not_depend_on_key_order(), test_event_id_follows_the_spec_definition(), test_event_id_includes_the_event_type(), test_lap_event_uses_date_start() (+10 more)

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
Cohesion: 0.15
Nodes (20): ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency, DriverPace (+12 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "apply_migrations"
Cohesion: 0.12
Nodes (20): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool() (+12 more)

### Community 19 - "ingest.py"
Cohesion: 0.18
Nodes (9): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), row_for(), TableSpec, write() (+1 more)

### Community 20 - "package.json"
Cohesion: 0.08
Nodes (35): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+27 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.07
Nodes (18): DeadLetterPublisher, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor, FakeStatus (+10 more)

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

### Community 33 - "producer/app/main.py"
Cohesion: 0.08
Nodes (10): Settings, connection_config(), JsonFormatter, main(), Control, effective_speed(), Pacer, ReplayEngine (+2 more)

### Community 34 - "RunRepository"
Cohesion: 0.14
Nodes (14): ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, new_run(), test_a_new_run_starts_and_a_second_active_run_is_refused(), test_a_restarting_worker_leaves_another_producers_active_run_alone() (+6 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.07
Nodes (24): Fetcher, query_time(), session_windows(), Source, fill_missing(), parse_timestamp(), quality_flags(), at() (+16 more)

### Community 36 - "test_api_analytics.py"
Cohesion: 0.12
Nodes (16): client(), get(), test_clean_only_returns_just_the_clean_laps(), test_comparisons_that_cannot_be_made_say_why(), test_every_lap_carries_its_classification(), test_fastest_clean_picks_each_drivers_best_clean_lap(), test_lap_analysis_measures_one_lap(), test_lap_analysis_reports_the_stints_clean_lap_trend() (+8 more)

### Community 37 - "test_openf1_client.py"
Cohesion: 0.09
Nodes (18): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, FakeTime, make_client() (+10 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.13
Nodes (16): client_config(), DeliveryFailed, KafkaPublisher, _log_error(), _log_throttle(), missing_topics(), FakeProducer, test_a_failure_is_not_carried_into_the_next_flush() (+8 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.23
Nodes (20): BatchProcessor, Message, car_events(), event(), load(), messages(), reference_events(), seeded() (+12 more)

### Community 41 - "api"
Cohesion: 0.25
Nodes (11): build, build, context, target, build, build, build, profiles (+3 more)

### Community 42 - "environment"
Cohesion: 0.18
Nodes (17): environment, environment, ADMIN_PASSWORD_HASH, CONSUMER_ID, CORS_ORIGINS, FETCH_WINDOW_SECONDS, JWT_SECRET, KAFKA_BOOTSTRAP_SERVERS (+9 more)

### Community 43 - "backend-integration"
Cohesion: 0.25
Nodes (9): env, DATABASE_URL, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP, producer-integration, defaults, env, name (+1 more)

### Community 44 - "postgres"
Cohesion: 0.15
Nodes (14): services, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, image, options, ports, env (+6 more)

### Community 45 - "services"
Cohesion: 0.17
Nodes (11): command, ports, restart, command, restart, name, services, api (+3 more)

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

### Community 50 - "test_anomaly_detector.py"
Cohesion: 0.06
Nodes (33): execute_run(), RunActive, RunOutcome, start_run(), main(), complete_run(), fail_run(), insert_run() (+25 more)

### Community 51 - "backend/app/main.py"
Cohesion: 0.12
Nodes (3): _age(), health(), create_app()

### Community 52 - "test_comparison.py"
Cohesion: 0.07
Nodes (47): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), _median() (+39 more)

### Community 53 - "test_consumer_kafka.py"
Cohesion: 0.24
Nodes (10): consumer_config(), committed(), count(), CrashBeforeOffsetCommit, drain(), make_worker(), publish(), test_a_crash_between_db_commit_and_offset_commit_reprocesses_without_duplicates() (+2 more)

### Community 54 - "consumer_worker.py"
Cohesion: 0.09
Nodes (7): ConsumerSettings, ConsumerWorker, DatabaseUnavailable, main(), ConsumerStatusStore, configure_logging(), JsonFormatter

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.08
Nodes (36): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+28 more)

### Community 56 - "dev.py"
Cohesion: 0.36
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
Cohesion: 0.17
Nodes (4): build_event(), canonical_json(), Envelope, EventType

### Community 64 - "json"
Cohesion: 0.19
Nodes (5): pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows(), test_event_serialises_to_plain_json()

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.17
Nodes (15): ClassifiedLap, CheckpointState, ConsumerState, Driver, Lap, ProducerState, ProgressTotals, ReplayStatus (+7 more)

### Community 68 - "RateLimiter"
Cohesion: 0.16
Nodes (4): RateLimiter, Clock, test_five_attempts_a_minute_per_client(), test_the_limiter_forgets_old_clients_so_its_memory_stays_bounded()

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "reads.py"
Cohesion: 0.35
Nodes (8): drivers(), lap_window(), list_sessions(), replay_status(), _rows(), session_detail(), session_exists(), telemetry()

### Community 71 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), Analytics (spec §9), Anomaly detection (spec §10), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 72 - "not_found"
Cohesion: 0.23
Nodes (8): _context(), driver_comparison(), lap_analysis(), race_events_endpoint(), get_telemetry(), _without_placeholders(), invalid(), not_found()

### Community 73 - "errors.py"
Cohesion: 0.18
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "queries.ts"
Cohesion: 0.29
Nodes (9): Driver, Health, Lap, ReplayStatus, SessionList, SessionSummary, Telemetry, TelemetryPoint (+1 more)

### Community 76 - "lttb_indices"
Cohesion: 0.29
Nodes (6): lttb_indices(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 78 - "test_replay_engine.py"
Cohesion: 0.11
Nodes (14): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_locked_out_source_pauses_with_the_reason_and_is_retried_on_resume() (+6 more)

### Community 79 - "tests/conftest.py"
Cohesion: 0.17
Nodes (5): database_url(), kafka_bootstrap(), kafka_topics(), pool(), _required_env()

### Community 80 - "numpy"
Cohesion: 0.15
Nodes (18): lap_report(), _max(), stint_summary(), brake_onsets(), consistency(), full_throttle_share(), gear_usage(), rpm_by_gear() (+10 more)

### Community 81 - "test_distance.py"
Cohesion: 0.13
Nodes (24): align(), braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace, _on_grid() (+16 more)

### Community 82 - "sessions.py"
Cohesion: 0.43
Nodes (4): get_drivers(), get_laps(), get_session(), list_sessions()

### Community 83 - "setup.ts"
Cohesion: 0.25
Nodes (4): @testing-library/jest-dom@8.0.0, @testing-library/react@16.3.3, @testing-library/jest-dom, @testing-library/react

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "api-fixtures.ts"
Cohesion: 0.29
Nodes (6): drivers, health, laps, replayStatus, sessions, telemetry

### Community 89 - "auth/admin.py"
Cohesion: 0.11
Nodes (11): auth_settings(), AuthSettings, not_configured(), require_admin(), run_anomaly_detection(), login(), AccessToken, DetectionRequest (+3 more)

### Community 90 - "test_control_plane.py"
Cohesion: 0.18
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (17): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict() (+9 more)

### Community 94 - "detector.py"
Cohesion: 0.16
Nodes (13): AlignedPair, LapClass, detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row() (+5 more)

### Community 95 - "corners.py"
Cohesion: 0.19
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "comparison.py"
Cohesion: 0.17
Nodes (12): _clean_floats(), compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary() (+4 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "test_auth.py"
Cohesion: 0.17
Nodes (8): create_token(), InvalidToken, verify_token(), test_login_returns_a_bearer_token_for_one_hour(), test_a_fresh_token_verifies(), test_a_malformed_hash_never_verifies(), test_a_token_names_the_admin_and_expires_in_an_hour(), test_bad_tokens_are_refused()

### Community 99 - "analytics_service.py"
Cohesion: 0.22
Nodes (7): classify(), completeness_map(), lap_input(), load_context(), _rows(), SessionContext, store_race_periods()

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "synthetic_race.py"
Cohesion: 0.23
Nodes (9): _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race(), seed() (+1 more)

### Community 104 - "uuid"
Cohesion: 0.37
Nodes (9): make_worker(), outcome(), send(), test_a_second_start_is_rejected_while_a_replay_is_active_and_stop_ends_it(), test_a_start_command_runs_a_replay_to_completion(), test_invalid_start_arguments_are_rejected_with_the_reason(), test_pause_resume_and_stop_are_rejected_when_nothing_is_running(), test_resume_restarts_an_interrupted_run_from_its_checkpoint() (+1 more)

### Community 105 - "passwords.py"
Cohesion: 0.19
Nodes (7): hash_password(), main(), verify_password(), test_admin_access_is_unavailable_when_it_is_not_configured(), test_a_password_verifies_against_its_hash_and_nothing_else(), test_the_hash_command_prints_a_hash_of_the_password(), test_the_hash_command_refuses_short_or_mismatched_passwords()

### Community 106 - "test_event_contracts.py"
Cohesion: 0.27
Nodes (7): validate_event(), mutated(), sample(), test_every_contract_sample_is_accepted(), test_malformed_events_are_rejected(), test_payload_is_parsed_into_the_model_for_its_type(), test_unknown_payload_fields_are_kept_for_forward_compatibility()

### Community 107 - "schemas/events.py"
Cohesion: 0.29
Nodes (9): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, StintPayload (+1 more)

### Community 108 - "controllers/anomalies.py"
Cohesion: 0.36
Nodes (5): get_anomaly(), _item(), list_anomalies(), Anomaly, AnomalyList

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "6. Kafka"
Cohesion: 0.22
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 111 - "Design System Specifications"
Cohesion: 0.40
Nodes (5): Border Radius (Concentric Design), Color System, Design System Specifications, Spacing System, Typography System

### Community 113 - "SF Symbols Integration"
Cohesion: 0.50
Nodes (4): Rendering Modes, SF Symbols Integration, Usage Guidelines, Web Implementation (Icon Font Alternative)

### Community 114 - "Form Design Patterns"
Cohesion: 0.67
Nodes (3): Form Design Patterns, Login Form, Settings Form (Grouped Style)

## Knowledge Gaps
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `3. OpenF1 data on the MVP session: what the code must handle`, `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `6. Kafka`, `7. Producer`, `dev.py`, `4. Architecture`, `8. Database`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Verification notes` connect `3. OpenF1 data on the MVP session: what the code must handle` to `detector.py`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `race_situation()` connect `detector.py` to `test_comparison.py`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `record_fixtures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._