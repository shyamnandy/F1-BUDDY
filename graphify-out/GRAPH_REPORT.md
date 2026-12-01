# Graph Report - F1-BUDDY  (2026-12-01)

## Corpus Check
- 269 files · ~315,113 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 2893 nodes · 6860 edges · 167 communities (137 shown, 30 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 355 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1143b8c9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Apple HIG Designer
- MASTER PROJECT EXECUTION PROMPT — v2
- Challenges 2: interview guide
- Apple HIG Design Reference Guide
- files
- apple-hig-designer/README.md
- components.jsx
- 3. OpenF1 data on the MVP session: what the code must handle
- test_events.py
- producer/app/main.py
- with
- contract_samples.py
- schemas/analytics.py
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- psycopg
- ingest.py
- devDependencies
- test_consumer_worker.py
- kafka-init
- AssistantPanel.tsx
- LapSlider.tsx
- ToolEnv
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
- test_ai_tools.py
- errors.py
- RacePeriod
- test_ai_quota.py
- consumer_worker.py
- test_anomaly_methods.py
- test_ai_loop.py
- Apple HIG UI Pattern Examples
- preferences.tsx
- kafka-init
- answer_question
- analysis.py
- Modal
- Worker
- json
- backend-integration
- api.py
- passwords.py
- compilerOptions
- reads.py
- test_race_state.py
- sessions.py
- Markdown.tsx
- healthcheck
- types.ts
- telemetry.py
- dev.py
- test_replay_engine.py
- service.py
- numpy
- test_distance.py
- test_api_ai.py
- browser_check.py
- re
- scripts
- test_auth.py
- test_ai_golden.py
- dev.py
- auth/admin.py
- eval.py
- postgres
- compute_state
- test_api_anomalies.py
- detector.py
- corners.py
- tests/conftest.py
- Page Layout Patterns
- SpeedChart.tsx
- RaceStrip.tsx
- Loading States
- test_api_reads.py
- client_ip
- execute_run
- check
- resolve_driver
- controllers/anomalies.py
- Component Patterns
- test_consumer_kafka.py
- Design System Specifications
- test_health.py
- SF Symbols Integration
- Form Design Patterns
- Deployment
- synthetic_race.py
- test_api_state.py
- verification-notes.md
- lookup_knowledge
- race_state.py
- schemas/events.py
- examples.py
- controllers/ai.py
- json
- test_api_ai_examples.py
- race.py
- repositories/anomalies.py
- agent_loop.py
- comparison.py
- track_status
- test_anomaly_cli.py
- test_anomaly_detector.py
- Phase 8 design: the dashboard, two personas and the race engineer panel
- Header.tsx
- 9. Analytics engine (deterministic Python, numpy)
- AiContext
- Review Focus
- FakeKafkaMessage
- RateLimiter
- parse_turn
- ModelUnavailable
- replay_engine.py
- 7. Producer
- eslint.config.js
- dependencies
- Envelope
- lap_times
- Backend
- 6. Kafka
- package.json
- FastAPI
- repositories/__init__.py
- setup.ts
- vite.config.ts
- 4. Architecture
- 8. Database
- vercel.json
- cloud_env

## God Nodes (most connected - your core abstractions)
1. `RacePeriod` - 33 edges
2. `answer_question()` - 31 edges
3. `ToolEnv` - 29 edges
4. `RunRepository` - 29 edges
5. `BatchProcessor` - 27 edges
6. `Model` - 25 edges
7. `main()` - 25 edges
8. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
9. `detect_driver()` - 24 edges
10. `loop()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `Task 8: Base components and formats` --references--> `formatLapTime()`  [INFERRED]
  docs/superpowers/plans/2026-11-30-phase8-slice1-frame.md → frontend/src/utils/format.ts
- `11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)` --references--> `choose_model()`  [INFERRED]
  docs/verification-notes.md → backend/app/ai/quota.py
- `12. Running order and the official result (Phase 8, 2026-11-30)` --references--> `session_results()`  [INFERRED]
  docs/verification-notes.md → backend/app/repositories/reads.py
- `11.4 Tools` --references--> `lookup_knowledge()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/ai/knowledge/__init__.py

## Import Cycles
- None detected.

## Communities (167 total, 30 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.11
Nodes (19): Accessibility Requirements, Additional Resources, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Color Contrast, Core Design Principles, Default Behavior (+11 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.12
Nodes (16): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+8 more)

### Community 2 - "Challenges 2: interview guide"
Cohesion: 0.22
Nodes (8): 1. The headline story: who won the race?, 2. Data source (OpenF1), 3. Pipeline and deployment, 4. Anomaly detection, 5. AI assistant, 6. Still open (mention these before they ask), Best stories to lead with, Challenges 2: interview guide

### Community 3 - "Apple HIG Design Reference Guide"
Cohesion: 0.10
Nodes (20): Alert Dialog, Apple HIG Design Reference Guide, Bottom Sheet, Complete Component Examples, Data Display Patterns, Data Table, Empty State, Empty States & Error Handling (+12 more)

### Community 4 - "files"
Cohesion: 0.05
Nodes (42): car_data, query, rows, query, rows, drivers, laps, window_end_exclusive (+34 more)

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
Cohesion: 0.12
Nodes (23): build_event(), canonical_json(), EventType, make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes(), test_event_id_does_not_depend_on_key_order() (+15 more)

### Community 9 - "producer/app/main.py"
Cohesion: 0.08
Nodes (8): configure_logging(), JsonFormatter, Settings, JsonFormatter, main(), StartArgs, effective_speed(), test_requested_speed_is_clamped_to_the_publish_cap()

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "contract_samples.py"
Cohesion: 0.25
Nodes (4): pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 12 - "schemas/analytics.py"
Cohesion: 0.15
Nodes (21): ClassifiedLap, ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency (+13 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.15
Nodes (15): apply_migrations(), main(), migration_files(), synthetic_race_db(), recorded_versions(), test_already_applied_migrations_are_skipped(), test_applies_pending_migrations_in_numeric_order_and_records_them(), test_failed_migration_is_rolled_back_and_not_recorded() (+7 more)

### Community 19 - "ingest.py"
Cohesion: 0.14
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 20 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, tailwindcss@4.3.5, @testing-library/react@16.3.3, @testing-library/user-event@14.6.13, @types/react@19.3.3, @types/react-dom@19.3.0, typescript@6.0.3, vitest@5.1.2 (+4 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.07
Nodes (19): DatabaseUnavailable, DeadLetterPublisher, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor (+11 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "AssistantPanel.tsx"
Cohesion: 0.07
Nodes (43): Task 11: The assistant panel, ExampleItem, Persona, SavedAnswer, AnswerView(), Chevron(), evidenceOf(), Fold() (+35 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.11
Nodes (21): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+13 more)

### Community 25 - "ToolEnv"
Cohesion: 0.16
Nodes (13): declaration(), execute(), register(), Tool, ToolEnv, _after(), AnomalyArgs, RaceEventArgs (+5 more)

### Community 26 - "Broker and client configuration"
Cohesion: 0.50
Nodes (3): Broker and client configuration, Client settings (Phases 2 and 3), Local broker (`docker-compose.yml`)

### Community 27 - "Kafka topics"
Cohesion: 0.50
Nodes (3): Aiven (cloud, Phase 9), Kafka topics, Local (Docker Compose)

### Community 33 - "producer/app/main.py"
Cohesion: 0.12
Nodes (5): Control, Pacer, ReplayEngine, ReplayPlan, TokenBucket

### Community 34 - "RunRepository"
Cohesion: 0.14
Nodes (14): ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, new_run(), test_a_new_run_starts_and_a_second_active_run_is_refused(), test_a_restarting_worker_leaves_another_producers_active_run_alone() (+6 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.13
Nodes (11): Fetcher, query_time(), session_windows(), Source, at(), FakeClient, test_a_requested_range_is_kept_inside_the_session(), test_car_window_asks_per_driver_inside_the_window_and_merges_by_time() (+3 more)

### Community 36 - "test_api_analytics.py"
Cohesion: 0.20
Nodes (11): client(), get(), test_clean_only_returns_just_the_clean_laps(), test_comparisons_that_cannot_be_made_say_why(), test_every_lap_carries_its_classification(), test_fastest_clean_picks_each_drivers_best_clean_lap(), test_lap_analysis_measures_one_lap(), test_lap_analysis_reports_the_stints_clean_lap_trend() (+3 more)

### Community 37 - "test_openf1_client.py"
Cohesion: 0.09
Nodes (19): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, FakeTime, make_client() (+11 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.12
Nodes (17): client_config(), connection_config(), DeliveryFailed, KafkaPublisher, _log_error(), _log_throttle(), missing_topics(), FakeProducer (+9 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.15
Nodes (26): BatchProcessor, Message, empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool(), recorded_race_db() (+18 more)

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
Cohesion: 0.09
Nodes (38): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), ApiError, Params, readBody(), shouldRetry(), DOT, PipelineStatus(), Row() (+30 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.12
Nodes (25): build_context(), call(), env(), error(), test_a_lap_beyond_the_race_is_an_error_result(), test_a_lap_range_uses_its_clean_laps(), test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags(), test_analyze_lap_reports_one_lap_without_its_trace() (+17 more)

### Community 51 - "errors.py"
Cohesion: 0.18
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "RacePeriod"
Cohesion: 0.05
Nodes (63): lap_conditions(), select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapClass, LapRow (+55 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.11
Nodes (17): Caps, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota, OverloadMemory (+9 more)

### Community 54 - "consumer_worker.py"
Cohesion: 0.16
Nodes (3): ConsumerSettings, ConsumerWorker, main()

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.08
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.15
Nodes (28): answer(), calls(), loop(), Model, Quota, test_a_blocked_response_is_reported_not_shown(), test_a_daily_429_on_the_primary_restarts_the_question_on_the_fallback(), test_a_long_per_minute_wait_is_not_made_inside_a_request() (+20 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "preferences.tsx"
Cohesion: 0.06
Nodes (42): App(), SETTLE_MS, queryClient, asPersona(), asTheme(), deviceTheme(), PreferencesContext, PreferencesProvider() (+34 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "answer_question"
Cohesion: 0.22
Nodes (9): system_prompt(), answer_question(), _cache_key(), _cached(), _log(), _response(), test_an_unknown_persona_is_refused(), test_each_persona_gets_the_shared_rules_and_its_own_style() (+1 more)

### Community 61 - "analysis.py"
Cohesion: 0.17
Nodes (15): _brief(), _channel_lap(), _channel_tool(), run(), ChannelArgs, CompareArgs, _faster(), LapArgs (+7 more)

### Community 63 - "Worker"
Cohesion: 0.11
Nodes (11): Command, CommandQueue, Worker, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason() (+3 more)

### Community 64 - "json"
Cohesion: 0.13
Nodes (17): classify_error(), http_options(), QuotaExceeded, APITimeoutError, body_429(), FakeHttpError, test_a_429_without_details_is_treated_as_per_minute_with_its_message_delay(), test_a_daily_quota_429_is_terminal_for_the_day() (+9 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.14
Nodes (21): CheckpointState, ConsumerState, Driver, FastestLap, OrderEntry, PeriodSpan, ProducerState, ProgressTotals (+13 more)

### Community 68 - "passwords.py"
Cohesion: 0.23
Nodes (6): hash_password(), main(), verify_password(), test_admin_access_is_unavailable_when_it_is_not_configured(), test_a_password_verifies_against_its_hash_and_nothing_else(), test_the_hash_command_prints_a_hash_of_the_password()

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "reads.py"
Cohesion: 0.26
Nodes (12): drivers(), lap_window(), list_sessions(), race_control_messages(), replay_status(), _rows(), session_detail(), session_results() (+4 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.25
Nodes (11): running_order(), st(), test_a_car_missing_its_latest_lap_is_not_called_retired(), test_a_car_without_status_is_retired_only_if_unfinished(), test_a_lapped_car_counts_the_laps_it_is_down(), test_a_stint_split_without_new_tyres_is_not_a_stop(), test_an_open_last_stint_covers_every_later_lap(), test_cars_rank_by_laps_completed_then_time() (+3 more)

### Community 72 - "sessions.py"
Cohesion: 0.27
Nodes (8): get_drivers(), get_laps(), get_results(), get_session(), get_state(), list_sessions(), session_exists(), not_found()

### Community 73 - "Markdown.tsx"
Cohesion: 0.36
Nodes (6): Block, blocksOf(), inline(), Markdown(), renderBlock(), startsBlock()

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.07
Nodes (47): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, Task 9: The shell (header, race strip, lap slider, race moment), apiGet(), apiPost(), AiAnswer, AiExamples, AiQuery, Driver (+39 more)

### Community 76 - "telemetry.py"
Cohesion: 0.16
Nodes (8): lttb_indices(), get_telemetry(), _without_placeholders(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "dev.py"
Cohesion: 0.19
Nodes (16): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), command(), down(), env_file_value() (+8 more)

### Community 78 - "test_replay_engine.py"
Cohesion: 0.11
Nodes (22): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_restarted_run_continues_after_its_checkpoint() (+14 more)

### Community 80 - "numpy"
Cohesion: 0.13
Nodes (18): lap_report(), _max(), stint_summary(), brake_onsets(), consistency(), full_throttle_share(), gear_usage(), rpm_by_gear() (+10 more)

### Community 81 - "test_distance.py"
Cohesion: 0.13
Nodes (24): align(), braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace, _on_grid() (+16 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.15
Nodes (20): answer(), api(), app_and_model(), ask(), calls(), test_a_bad_persona_page_or_lap_is_refused(), test_a_blocked_answer_comes_back_as_a_message(), test_a_cached_answer_does_not_use_an_hourly_question() (+12 more)

### Community 83 - "browser_check.py"
Cohesion: 0.13
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.19
Nodes (9): KnowledgeArgs, KnowledgeTopic, load_topic(), test_each_persona_features_one_question_per_segment_for_any_session(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence() (+1 more)

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "test_auth.py"
Cohesion: 0.16
Nodes (9): create_token(), InvalidToken, verify_token(), test_login_returns_a_bearer_token_for_one_hour(), test_a_fresh_token_verifies(), test_a_malformed_hash_never_verifies(), test_a_token_names_the_admin_and_expires_in_an_hour(), test_bad_tokens_are_refused() (+1 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.17
Nodes (17): asserts_fault(), Golden, Score, score(), select(), summary(), golden(), test_a_correct_answer_with_the_right_tool_passes() (+9 more)

### Community 88 - "dev.py"
Cohesion: 0.12
Nodes (8): fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable, write_json()

### Community 89 - "auth/admin.py"
Cohesion: 0.16
Nodes (8): auth_settings(), AuthSettings, not_configured(), require_admin(), login(), AccessToken, LoginRequest, ApiError

### Community 90 - "eval.py"
Cohesion: 0.16
Nodes (3): EvalQuota, main(), declarations()

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "compute_state"
Cohesion: 0.24
Nodes (4): compute_state(), race_state(), acronym(), entry()

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (17): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict() (+9 more)

### Community 94 - "detector.py"
Cohesion: 0.16
Nodes (12): AlignedPair, detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row(), _scaled_distance() (+4 more)

### Community 95 - "corners.py"
Cohesion: 0.22
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "tests/conftest.py"
Cohesion: 0.27
Nodes (5): database_url(), kafka_bootstrap(), kafka_topics(), pool(), _required_env()

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "SpeedChart.tsx"
Cohesion: 0.21
Nodes (15): Telemetry, AXIS_LINE, Props, SPEED_TICKS, SpeedChart(), TICK, CARD_SURFACE, contrast() (+7 more)

### Community 99 - "RaceStrip.tsx"
Cohesion: 0.13
Nodes (19): OrderEntry, TrackStatus, WeatherNow, AppShell(), Moment(), occasion(), place(), RaceStrip() (+11 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "test_api_reads.py"
Cohesion: 0.12
Nodes (10): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_replay_status_brings_producer_consumer_and_progress_together(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404() (+2 more)

### Community 104 - "client_ip"
Cohesion: 0.24
Nodes (7): client_ip(), make_request(), test_a_configured_header_that_is_missing_falls_back_to_the_socket_address(), test_a_list_valued_header_uses_its_first_address(), test_no_socket_address_and_no_header_gives_unknown(), test_the_configured_header_wins_over_the_socket_address(), test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers()

### Community 105 - "execute_run"
Cohesion: 0.25
Nodes (7): execute_run(), RunActive, RunOutcome, start_run(), test_a_run_still_running_after_30_minutes_counts_as_interrupted(), test_an_unknown_session_is_refused(), test_only_one_run_at_a_time_per_session()

### Community 106 - "check"
Cohesion: 0.22
Nodes (12): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_an_answer_built_from_tool_numbers_is_verified(), test_an_answer_without_numbers_is_trivially_verified() (+4 more)

### Community 107 - "resolve_driver"
Cohesion: 0.20
Nodes (8): DriverRefError, _norm(), resolve_driver(), RosterEntry, any_of(), test_an_ambiguous_reference_asks_rather_than_guesses(), test_numbers_acronyms_and_names_resolve(), test_unknown_references_say_so()

### Community 108 - "controllers/anomalies.py"
Cohesion: 0.15
Nodes (9): run_anomaly_detection(), get_anomaly(), _item(), list_anomalies(), Anomaly, AnomalyList, DetectionRequest, DetectionRun (+1 more)

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.17
Nodes (11): consumer_config(), ConsumerStatusStore, committed(), count(), CrashBeforeOffsetCommit, drain(), make_worker(), publish() (+3 more)

### Community 111 - "Design System Specifications"
Cohesion: 0.40
Nodes (5): Border Radius (Concentric Design), Color System, Design System Specifications, Spacing System, Typography System

### Community 112 - "test_health.py"
Cohesion: 0.15
Nodes (6): client(), get_health(), test_a_heartbeat_older_than_30_seconds_means_offline(), test_an_unreachable_database_returns_503(), test_fresh_heartbeats_mark_both_workers_alive(), test_missing_workers_are_reported_but_health_stays_200()

### Community 113 - "SF Symbols Integration"
Cohesion: 0.50
Nodes (4): Rendering Modes, SF Symbols Integration, Usage Guidelines, Web Implementation (Icon Font Alternative)

### Community 114 - "Form Design Patterns"
Cohesion: 0.67
Nodes (3): Form Design Patterns, Login Form, Settings Form (Grouped Style)

### Community 115 - "Deployment"
Cohesion: 0.13
Nodes (14): 1. Admin secrets, 2. Supabase, 3. Aiven Kafka, 4. `.env.cloud` (laptop only), 5. Render, 6. Vercel, 7. Connect them, 8. Keep-alive (+6 more)

### Community 116 - "synthetic_race.py"
Cohesion: 0.23
Nodes (9): _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race(), seed() (+1 more)

### Community 118 - "verification-notes.md"
Cohesion: 0.09
Nodes (16): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters, How a replay works, Modes (+8 more)

### Community 119 - "lookup_knowledge"
Cohesion: 0.08
Nodes (25): lookup_knowledge(), 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 13. Race state (Phase 8 slice 1, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures (+17 more)

### Community 120 - "race_state.py"
Cohesion: 0.23
Nodes (7): _is_continuation(), _laps_by_driver(), OrderRow, real_stops(), _stints_by_driver(), tyre_on_lap(), unfinished_laps()

### Community 121 - "schemas/events.py"
Cohesion: 0.22
Nodes (10): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+2 more)

### Community 122 - "examples.py"
Cohesion: 0.17
Nodes (10): Example, generate(), main(), saved_examples(), GeminiClient, AiSettings, _evidence_and_limitations(), normalise() (+2 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.14
Nodes (9): examples(), query(), AiAnswer, AiExamples, AiQuery, ExampleItem, Grounding, SavedAnswer (+1 more)

### Community 132 - "json"
Cohesion: 0.25
Nodes (8): validate_event(), mutated(), sample(), test_a_classification_row_from_another_kind_of_session_is_accepted(), test_every_contract_sample_is_accepted(), test_malformed_events_are_rejected(), test_payload_is_parsed_into_the_model_for_its_type(), test_unknown_payload_fields_are_kept_for_forward_compatibility()

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.21
Nodes (6): clean_log(), client(), db(), log_row(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona()

### Community 134 - "race.py"
Cohesion: 0.14
Nodes (12): compact(), _blue_flag(), RaceControlArgs, RaceResultArgs, run_control(), run_order(), run_result(), RunningOrderArgs (+4 more)

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.19
Nodes (7): run_anomalies(), complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "agent_loop.py"
Cohesion: 0.13
Nodes (11): AgentLoop, intent_of(), LoopResult, _problem_message(), QuotaStore, ModelClient, first_message(), regrounding_message() (+3 more)

### Community 137 - "comparison.py"
Cohesion: 0.23
Nodes (9): _clean_floats(), compare(), LapInput, _limitations(), standing_limitations(), _sub(), _summary(), _when() (+1 more)

### Community 138 - "track_status"
Cohesion: 0.24
Nodes (9): laps_completed_at(), latest_message(), _parse(), race_start(), track_status(), test_messages_may_carry_iso_dates(), test_messages_sharing_a_date_resolve_to_the_one_listed_last(), test_the_moment_resolves_to_the_leaders_lap() (+1 more)

### Community 139 - "test_anomaly_cli.py"
Cohesion: 0.24
Nodes (6): main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 140 - "test_anomaly_detector.py"
Cohesion: 0.17
Nodes (14): anomalies(), detected(), laps_with(), one(), query(), race(), test_a_braking_onset_shift_names_its_zone(), test_a_failed_run_is_recorded_and_keeps_the_previous_results() (+6 more)

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.11
Nodes (19): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 5.1 Personas, 5.2 Themes (+11 more)

### Community 142 - "Header.tsx"
Cohesion: 0.09
Nodes (28): Header(), ICON, Moon(), PERSONAS, sessionLabel(), Sun(), DriverChip(), Props (+20 more)

### Community 143 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 144 - "AiContext"
Cohesion: 0.25
Nodes (5): AiContext, context_block(), _viewing(), test_the_context_names_the_session_roster_periods_and_limitations(), test_the_context_says_which_page_and_lap_the_user_is_looking_at()

### Community 145 - "Review Focus"
Cohesion: 0.20
Nodes (9): fastest_lap(), test_a_session_without_laps_answers_lap_zero(), test_fastest_lap_ties_go_to_the_earlier_lap_then_lower_car(), Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 12: Browser check, saved examples, docs, Task 1: Race state at a lap (pure analytics) (+1 more)

### Community 147 - "RateLimiter"
Cohesion: 0.22
Nodes (4): RateLimiter, Clock, test_five_attempts_a_minute_per_client(), test_the_limiter_forgets_old_clients_so_its_memory_stays_bounded()

### Community 148 - "parse_turn"
Cohesion: 0.43
Nodes (4): ModelTurn, parse_turn(), test_function_calls_are_listed_and_the_steps_kept_unchanged(), test_the_answer_text_is_joined_from_model_output()

### Community 150 - "replay_engine.py"
Cohesion: 0.13
Nodes (15): fill_missing(), parse_timestamp(), quality_flags(), _Stopped, test_impossible_values_are_flagged(), test_missing_fields_become_null_and_zero_stays_zero(), test_missing_values_are_not_flagged(), test_normal_sample_has_no_flags() (+7 more)

### Community 151 - "7. Producer"
Cohesion: 0.40
Nodes (5): 7.1 Replay workflow, 7.2 Run statuses, 7.3 Control through the database, 7.4 Three positions, never conflated, 7. Producer

### Community 152 - "eslint.config.js"
Cohesion: 0.18
Nodes (10): eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, typescript-eslint@8.74.0, eslint, @eslint/js, eslint-plugin-react-hooks (+2 more)

### Community 153 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, react-dom (+2 more)

### Community 155 - "lap_times"
Cohesion: 0.36
Nodes (8): lap_times(), lap(), s(), test_a_lap_never_finished_ends_the_count(), test_a_lap_without_a_time_uses_the_line_crossing_timestamps(), test_fastest_lap_so_far_ignores_later_laps(), test_latest_message_skips_blue_flags(), test_timestamps_may_be_iso_strings()

### Community 156 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 157 - "6. Kafka"
Cohesion: 0.22
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 158 - "package.json"
Cohesion: 0.22
Nodes (8): jsdom@29.1.1, vite@8.4.0, name, private, type, version, jsdom, vite

### Community 162 - "vite.config.ts"
Cohesion: 0.40
Nodes (4): @tailwindcss/vite@4.3.5, @vitejs/plugin-react@6.3.0, @tailwindcss/vite, @vitejs/plugin-react

### Community 163 - "4. Architecture"
Cohesion: 0.50
Nodes (4): 4.1 Data flow, 4.2 Responsibilities, 4.3 Runtime modes, 4. Architecture

### Community 164 - "8. Database"
Cohesion: 0.50
Nodes (4): 8.1 Access and migrations, 8.3 Storage budget, 8.4 Query rules, 8. Database

### Community 165 - "vercel.json"
Cohesion: 0.50
Nodes (3): framework, rewrites, $schema

## Knowledge Gaps
- **30 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Review Focus` connect `Review Focus` to `reads.py`, `test_race_state.py`, `types.ts`, `Overview.tsx`, `test_ai_golden.py`, `AssistantPanel.tsx`, `ToolEnv`, `examples.py`, `answer_question`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Task 7: Tokens, preferences (theme and persona), URL state, API client and types` connect `types.ts` to `Review Focus`, `preferences.tsx`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status)` connect `Overview.tsx` to `Review Focus`, `types.ts`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._