# Graph Report - F1-BUDDY  (2026-11-30)

## Corpus Check
- 205 files · ~265,328 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 2301 nodes · 5308 edges · 138 communities (109 shown, 29 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 248 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c9c56765`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Apple HIG Designer
- MASTER PROJECT EXECUTION PROMPT — v2
- FakeKafkaMessage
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
- psycopg
- schemas/events.py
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
- replay_engine.py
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
- service.py
- test_comparison.py
- datetime
- consumer_worker.py
- test_anomaly_methods.py
- test_ai_loop.py
- Apple HIG UI Pattern Examples
- Overview.test.tsx
- kafka-init
- agent_loop.py
- analysis.py
- Modal
- Worker
- json
- backend-integration
- api.py
- RateLimiter
- compilerOptions
- reads.py
- Backend
- controllers/analytics.py
- errors.py
- healthcheck
- queries.ts
- telemetry.py
- test_ai_tools.py
- test_replay_engine.py
- producer/app/main.py
- numpy
- test_distance.py
- test_api_ai.py
- setup.ts
- re
- scripts
- api-fixtures.ts
- test_ai_golden.py
- dev.py
- auth/admin.py
- test_control_plane.py
- postgres
- test_api_anomalies.py
- detector.py
- corners.py
- uuid
- Page Layout Patterns
- test_auth.py
- Loading States
- test_api_reads.py
- uuid
- passwords.py
- check
- resolve_driver
- controllers/anomalies.py
- Component Patterns
- test_consumer_kafka.py
- Design System Specifications
- test_health.py
- SF Symbols Integration
- Form Design Patterns
- Verification notes
- synthetic_race.py
- contract_samples.py
- backend/README.md
- fetcher.py
- Frontend
- Producer
- test_fetcher.py
- controllers/ai.py
- ModelUnavailable
- EvalQuota
- replay.py
- TokenBucket
- ToolOutcome
- Envelope

## God Nodes (most connected - your core abstractions)
1. `RunRepository` - 29 edges
2. `BatchProcessor` - 27 edges
3. `RacePeriod` - 27 edges
4. `answer_question()` - 25 edges
5. `main()` - 25 edges
6. `Model` - 24 edges
7. `loop()` - 24 edges
8. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
9. `detect_driver()` - 24 edges
10. `Control` - 23 edges

## Surprising Connections (you probably didn't know these)
- `11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)` --references--> `choose_model()`  [INFERRED]
  docs/verification-notes.md → backend/app/ai/quota.py
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `11.4 Tools` --references--> `lookup_knowledge()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/ai/knowledge/__init__.py
- `11.5 System prompt rules` --references--> `lookup_knowledge()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/ai/knowledge/__init__.py
- `19. Implementation phases` --references--> `lookup_knowledge()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/ai/knowledge/__init__.py

## Import Cycles
- None detected.

## Communities (138 total, 29 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.11
Nodes (19): Accessibility Requirements, Additional Resources, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Color Contrast, Core Design Principles, Default Behavior (+11 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.12
Nodes (16): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+8 more)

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
Cohesion: 0.18
Nodes (11): 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit, 3.7 Race control, 3.7a Gear and brake under braking (found in Phase 6) (+3 more)

### Community 8 - "test_events.py"
Cohesion: 0.13
Nodes (21): build_event(), canonical_json(), make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes(), test_event_id_does_not_depend_on_key_order(), test_event_id_follows_the_spec_definition() (+13 more)

### Community 9 - "11. AI Race Engineer assistant"
Cohesion: 0.14
Nodes (14): lookup_knowledge(), 6. Spec changes from this phase, 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules (+6 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 12 - "schemas/analytics.py"
Cohesion: 0.15
Nodes (20): ClassifiedLap, ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency (+12 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.18
Nodes (14): apply_migrations(), main(), migration_files(), recorded_versions(), test_already_applied_migrations_are_skipped(), test_applies_pending_migrations_in_numeric_order_and_records_them(), test_failed_migration_is_rolled_back_and_not_recorded(), test_files_that_are_not_numbered_sql_are_ignored() (+6 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.08
Nodes (25): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), row_for(), TableSpec, write() (+17 more)

### Community 20 - "package.json"
Cohesion: 0.08
Nodes (35): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+27 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.07
Nodes (19): DatabaseUnavailable, DeadLetterPublisher, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor (+11 more)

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

### Community 33 - "producer/app/main.py"
Cohesion: 0.14
Nodes (4): Control, Pacer, ReplayEngine, ReplayPlan

### Community 34 - "RunRepository"
Cohesion: 0.14
Nodes (14): ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, new_run(), test_a_new_run_starts_and_a_second_active_run_is_refused(), test_a_restarting_worker_leaves_another_producers_active_run_alone() (+6 more)

### Community 35 - "replay_engine.py"
Cohesion: 0.13
Nodes (14): fill_missing(), parse_timestamp(), quality_flags(), _Stopped, test_impossible_values_are_flagged(), test_missing_fields_become_null_and_zero_stays_zero(), test_missing_values_are_not_flagged(), test_normal_sample_has_no_flags() (+6 more)

### Community 36 - "test_api_analytics.py"
Cohesion: 0.20
Nodes (11): client(), get(), test_clean_only_returns_just_the_clean_laps(), test_comparisons_that_cannot_be_made_say_why(), test_every_lap_carries_its_classification(), test_fastest_clean_picks_each_drivers_best_clean_lap(), test_lap_analysis_measures_one_lap(), test_lap_analysis_reports_the_stints_clean_lap_trend() (+3 more)

### Community 37 - "test_openf1_client.py"
Cohesion: 0.09
Nodes (17): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, FakeTime, make_client() (+9 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.09
Nodes (25): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka (+17 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.20
Nodes (21): BatchProcessor, Message, recorded_race_db(), car_events(), event(), load(), messages(), reference_events() (+13 more)

### Community 41 - "api"
Cohesion: 0.25
Nodes (11): build, build, context, target, build, build, build, profiles (+3 more)

### Community 42 - "environment"
Cohesion: 0.11
Nodes (25): environment, environment, ADMIN_PASSWORD_HASH, AI_FALLBACK_DAILY_REQUEST_CAP, AI_GROUNDING_RETRY, AI_PER_IP_HOURLY_CAP, AI_PRIMARY_DAILY_REQUEST_CAP, CONSUMER_ID (+17 more)

### Community 43 - "backend-integration"
Cohesion: 0.25
Nodes (9): env, DATABASE_URL, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP, producer-integration, defaults, env, name (+1 more)

### Community 44 - "postgres"
Cohesion: 0.15
Nodes (14): services, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, image, options, ports, env (+6 more)

### Community 45 - "services"
Cohesion: 0.17
Nodes (11): command, ports, restart, name, command, restart, services, api (+3 more)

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
Cohesion: 0.07
Nodes (30): execute_run(), RunActive, RunOutcome, start_run(), main(), run_anomaly_detection(), DetectionRequest, DetectionStarted (+22 more)

### Community 51 - "service.py"
Cohesion: 0.09
Nodes (12): AiSettings, answer_question(), _cache_key(), _cached(), _evidence_and_limitations(), ip_hasher(), _log(), normalise() (+4 more)

### Community 52 - "test_comparison.py"
Cohesion: 0.07
Nodes (49): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), _median() (+41 more)

### Community 53 - "datetime"
Cohesion: 0.11
Nodes (17): Caps, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota, OverloadMemory (+9 more)

### Community 54 - "consumer_worker.py"
Cohesion: 0.10
Nodes (6): ConsumerSettings, ConsumerWorker, main(), ConsumerStatusStore, configure_logging(), JsonFormatter

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.08
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.16
Nodes (24): answer(), calls(), loop(), Model, Quota, test_a_blocked_response_is_reported_not_shown(), test_a_daily_429_on_the_primary_restarts_the_question_on_the_fallback(), test_a_long_per_minute_wait_is_not_made_inside_a_request() (+16 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "Overview.test.tsx"
Cohesion: 0.12
Nodes (18): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, App() (+10 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "agent_loop.py"
Cohesion: 0.13
Nodes (8): AgentLoop, intent_of(), LoopResult, _problem_message(), QuotaStore, ModelClient, first_message(), regrounding_message()

### Community 61 - "analysis.py"
Cohesion: 0.06
Nodes (35): _brief(), _channel_lap(), _channel_tool(), run(), ChannelArgs, CompareArgs, _faster(), LapArgs (+27 more)

### Community 64 - "json"
Cohesion: 0.14
Nodes (17): classify_error(), http_options(), QuotaExceeded, APITimeoutError, body_429(), FakeHttpError, test_a_429_without_details_is_treated_as_per_minute_with_its_message_delay(), test_a_daily_quota_429_is_terminal_for_the_day() (+9 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.21
Nodes (14): CheckpointState, ConsumerState, Driver, Lap, ProducerState, ProgressTotals, ReplayStatus, RunState (+6 more)

### Community 68 - "RateLimiter"
Cohesion: 0.22
Nodes (4): RateLimiter, Clock, test_five_attempts_a_minute_per_client(), test_the_limiter_forgets_old_clients_so_its_memory_stays_bounded()

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "reads.py"
Cohesion: 0.35
Nodes (8): drivers(), lap_window(), list_sessions(), replay_status(), _rows(), session_detail(), session_exists(), telemetry()

### Community 71 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 72 - "controllers/analytics.py"
Cohesion: 0.20
Nodes (13): _context(), driver_comparison(), lap_analysis(), race_events_endpoint(), get_drivers(), get_laps(), get_session(), list_sessions() (+5 more)

### Community 73 - "errors.py"
Cohesion: 0.18
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "queries.ts"
Cohesion: 0.29
Nodes (9): Driver, Health, Lap, ReplayStatus, SessionList, SessionSummary, Telemetry, TelemetryPoint (+1 more)

### Community 76 - "telemetry.py"
Cohesion: 0.16
Nodes (9): lttb_indices(), get_telemetry(), _without_placeholders(), invalid(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole() (+1 more)

### Community 77 - "test_ai_tools.py"
Cohesion: 0.16
Nodes (17): declarations(), call(), env(), error(), test_a_lap_range_uses_its_clean_laps(), test_analyze_lap_reports_one_lap_without_its_trace(), test_anomalies_come_from_the_stored_results(), test_anomalies_say_when_detection_has_not_run() (+9 more)

### Community 78 - "test_replay_engine.py"
Cohesion: 0.12
Nodes (14): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_locked_out_source_pauses_with_the_reason_and_is_retried_on_resume() (+6 more)

### Community 79 - "producer/app/main.py"
Cohesion: 0.08
Nodes (7): Command, Settings, JsonFormatter, main(), StartArgs, effective_speed(), test_requested_speed_is_clamped_to_the_publish_cap()

### Community 80 - "numpy"
Cohesion: 0.10
Nodes (28): _clean_floats(), compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary() (+20 more)

### Community 81 - "test_distance.py"
Cohesion: 0.12
Nodes (26): align(), braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace, _on_grid() (+18 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.15
Nodes (18): ModelTurn, parse_turn(), answer(), ask(), calls(), test_a_blocked_answer_comes_back_as_a_message(), test_a_cached_answer_does_not_use_an_hourly_question(), test_a_question_is_answered_with_its_tools_evidence_and_grounding() (+10 more)

### Community 83 - "setup.ts"
Cohesion: 0.25
Nodes (4): @testing-library/jest-dom@8.0.0, @testing-library/react@16.3.3, @testing-library/jest-dom, @testing-library/react

### Community 84 - "re"
Cohesion: 0.20
Nodes (8): KnowledgeArgs, KnowledgeTopic, load_topic(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence(), test_no_topic_contains_a_number_that_could_pass_for_a_measurement()

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "api-fixtures.ts"
Cohesion: 0.29
Nodes (6): drivers, health, laps, replayStatus, sessions, telemetry

### Community 87 - "test_ai_golden.py"
Cohesion: 0.15
Nodes (16): main(), asserts_fault(), Golden, Score, score(), select(), summary(), GeminiClient (+8 more)

### Community 88 - "dev.py"
Cohesion: 0.08
Nodes (21): 15. Local development and CI, ai_eval(), backfill(), command(), down(), env_file_value(), infrastructure(), main() (+13 more)

### Community 89 - "auth/admin.py"
Cohesion: 0.14
Nodes (9): auth_settings(), AuthSettings, not_configured(), require_admin(), login(), AccessToken, DetectionRun, LoginRequest (+1 more)

### Community 90 - "test_control_plane.py"
Cohesion: 0.23
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.13
Nodes (16): admin(), anomalies(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict(), test_a_session_without_a_detection_run_says_so() (+8 more)

### Community 94 - "detector.py"
Cohesion: 0.13
Nodes (14): AlignedPair, detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row(), _scaled_distance() (+6 more)

### Community 95 - "corners.py"
Cohesion: 0.22
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "uuid"
Cohesion: 0.15
Nodes (11): empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool(), synthetic_race_db(), database_url(), kafka_bootstrap() (+3 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "test_auth.py"
Cohesion: 0.16
Nodes (9): create_token(), InvalidToken, verify_token(), test_login_returns_a_bearer_token_for_one_hour(), test_a_fresh_token_verifies(), test_a_malformed_hash_never_verifies(), test_a_token_names_the_admin_and_expires_in_an_hour(), test_bad_tokens_are_refused() (+1 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "test_api_reads.py"
Cohesion: 0.12
Nodes (10): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_replay_status_brings_producer_consumer_and_progress_together(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404() (+2 more)

### Community 104 - "uuid"
Cohesion: 0.38
Nodes (9): make_worker(), outcome(), send(), test_a_second_start_is_rejected_while_a_replay_is_active_and_stop_ends_it(), test_a_start_command_runs_a_replay_to_completion(), test_invalid_start_arguments_are_rejected_with_the_reason(), test_pause_resume_and_stop_are_rejected_when_nothing_is_running(), test_resume_restarts_an_interrupted_run_from_its_checkpoint() (+1 more)

### Community 105 - "passwords.py"
Cohesion: 0.21
Nodes (7): hash_password(), main(), verify_password(), client(), test_admin_access_is_unavailable_when_it_is_not_configured(), test_a_password_verifies_against_its_hash_and_nothing_else(), test_the_hash_command_prints_a_hash_of_the_password()

### Community 106 - "check"
Cohesion: 0.22
Nodes (12): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_an_answer_built_from_tool_numbers_is_verified(), test_an_answer_without_numbers_is_trivially_verified() (+4 more)

### Community 107 - "resolve_driver"
Cohesion: 0.12
Nodes (12): AiContext, build_context(), context_block(), DriverRefError, _norm(), resolve_driver(), RosterEntry, any_of() (+4 more)

### Community 108 - "controllers/anomalies.py"
Cohesion: 0.31
Nodes (5): get_anomaly(), _item(), list_anomalies(), Anomaly, AnomalyList

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.24
Nodes (10): consumer_config(), committed(), count(), CrashBeforeOffsetCommit, drain(), make_worker(), publish(), test_a_crash_between_db_commit_and_offset_commit_reprocesses_without_duplicates() (+2 more)

### Community 111 - "Design System Specifications"
Cohesion: 0.40
Nodes (5): Border Radius (Concentric Design), Color System, Design System Specifications, Spacing System, Typography System

### Community 112 - "test_health.py"
Cohesion: 0.33
Nodes (5): get_health(), test_a_heartbeat_older_than_30_seconds_means_offline(), test_an_unreachable_database_returns_503(), test_fresh_heartbeats_mark_both_workers_alive(), test_missing_workers_are_reported_but_health_stays_200()

### Community 113 - "SF Symbols Integration"
Cohesion: 0.50
Nodes (4): Rendering Modes, SF Symbols Integration, Usage Guidelines, Web Implementation (Icon Font Alternative)

### Community 114 - "Form Design Patterns"
Cohesion: 0.67
Nodes (3): Form Design Patterns, Login Form, Settings Form (Grouped Style)

### Community 115 - "Verification notes"
Cohesion: 0.22
Nodes (9): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures, 7. Still to verify, 8. Render fit test (Phase 3, 2026-11-29), 9. Turn-number check (Phase 5, 2026-11-30) (+1 more)

### Community 116 - "synthetic_race.py"
Cohesion: 0.23
Nodes (9): _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race(), seed() (+1 more)

### Community 117 - "contract_samples.py"
Cohesion: 0.20
Nodes (5): pick_records(), write_samples(), EventType, test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 118 - "backend/README.md"
Cohesion: 0.22
Nodes (5): Data source, F1 Telemetry Intelligence Platform, Layout, Local development, start-render.sh script

### Community 119 - "fetcher.py"
Cohesion: 0.23
Nodes (3): Fetcher, query_time(), Source

### Community 120 - "Frontend"
Cohesion: 0.40
Nodes (4): Checks, Frontend, Pages, Run it

### Community 121 - "Producer"
Cohesion: 0.33
Nodes (5): How a replay works, Modes, Producer, Settings, Tests

### Community 122 - "test_fetcher.py"
Cohesion: 0.24
Nodes (8): session_windows(), at(), FakeClient, test_a_requested_range_is_kept_inside_the_session(), test_car_window_asks_per_driver_inside_the_window_and_merges_by_time(), test_last_window_is_cut_at_the_session_end(), test_reference_data_is_fetched_for_every_endpoint_of_the_session(), test_windows_cover_the_whole_session_without_gaps_or_overlaps()

### Community 131 - "controllers/ai.py"
Cohesion: 0.26
Nodes (5): query(), AiAnswer, AiQuery, Grounding, ToolCall

### Community 132 - "ModelUnavailable"
Cohesion: 0.25
Nodes (4): ModelUnavailable, api(), app_and_model(), Model

### Community 136 - "ToolOutcome"
Cohesion: 0.70
Nodes (5): ToolOutcome, test_parallel_calls_run_concurrently_and_return_in_call_order(), run(), tool(), run()

## Knowledge Gaps
- **29 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `test_kafka_producer.py`, `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `backend/README.md`, `7. Producer`, `dev.py`, `4. Architecture`, `8. Database`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `lookup_knowledge()` connect `11. AI Race Engineer assistant` to `re`, `analysis.py`, `Backend`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `19. Implementation phases` connect `11. AI Race Engineer assistant` to `MASTER PROJECT EXECUTION PROMPT — v2`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._