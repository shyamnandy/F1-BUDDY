# Graph Report - F1-BUDDY  (2026-12-01)

## Corpus Check
- 265 files · ~312,789 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 2851 nodes · 6800 edges · 155 communities (123 shown, 32 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 360 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7353c039`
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
- logging_config.py
- with
- contract_samples.py
- schemas/analytics.py
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- psycopg
- ingest.py
- package.json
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
- backend/app/main.py
- RacePeriod
- test_ai_quota.py
- consumer_worker.py
- test_anomaly_methods.py
- test_ai_loop.py
- Apple HIG UI Pattern Examples
- preferences.tsx
- kafka-init
- agent_loop.py
- analysis.py
- Modal
- Worker
- json
- backend-integration
- api.py
- test_auth.py
- compilerOptions
- reads.py
- test_race_state.py
- analytics_service.py
- AnswerView.tsx
- healthcheck
- types.ts
- telemetry.py
- dev.py
- test_replay_engine.py
- StartArgs
- numpy
- test_distance.py
- test_api_ai.py
- browser_check.py
- re
- scripts
- RunningOrderCard.test.tsx
- test_ai_golden.py
- dev.py
- auth/admin.py
- test_control_plane.py
- postgres
- compute_state
- test_api_anomalies.py
- detector.py
- corners.py
- tests/conftest.py
- Page Layout Patterns
- SpeedChart.tsx
- ui.test.tsx
- Loading States
- test_api_reads.py
- uuid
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
- Verification notes
- synthetic_race.py
- test_api_state.py
- verification-notes.md
- lookup_knowledge
- Frontend
- schemas/events.py
- service.py
- controllers/ai.py
- json
- test_api_ai_examples.py
- race.py
- repositories/anomalies.py
- AgentLoop
- comparison.py
- cars_in
- test_anomaly_cli.py
- test_anomaly_detector.py
- Phase 8 design: the dashboard, two personas and the race engineer panel
- useUrlState
- 9. Analytics engine (deterministic Python, numpy)
- run_anomaly_detection
- Review Focus
- FakeKafkaMessage
- 5. Decisions taken with the owner
- parse_turn
- ModelUnavailable
- replay_engine.py
- 7. Producer
- JsonFormatter
- effective_speed

## God Nodes (most connected - your core abstractions)
1. `RacePeriod` - 33 edges
2. `answer_question()` - 31 edges
3. `ToolEnv` - 29 edges
4. `RunRepository` - 29 edges
5. `BatchProcessor` - 27 edges
6. `Model` - 25 edges
7. `main()` - 25 edges
8. `detect_driver()` - 24 edges
9. `loop()` - 24 edges
10. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges

## Surprising Connections (you probably didn't know these)
- `11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)` --references--> `choose_model()`  [INFERRED]
  docs/verification-notes.md → backend/app/ai/quota.py
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `12. Running order and the official result (Phase 8, 2026-11-30)` --references--> `session_results()`  [INFERRED]
  docs/verification-notes.md → backend/app/repositories/reads.py
- `Task 8: Base components and formats` --references--> `formatLapTime()`  [INFERRED]
  docs/superpowers/plans/2026-11-30-phase8-slice1-frame.md → frontend/src/utils/format.ts
- `Task 5: Example questions with saved answers` --references--> `saved_examples()`  [INFERRED]
  docs/superpowers/plans/2026-11-30-phase8-slice1-frame.md → backend/app/ai/examples.py

## Import Cycles
- None detected.

## Communities (155 total, 32 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.11
Nodes (19): Accessibility Requirements, Additional Resources, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Color Contrast, Core Design Principles, Default Behavior (+11 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.08
Nodes (24): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+16 more)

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
Cohesion: 0.11
Nodes (24): build_event(), canonical_json(), Envelope, EventType, make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes() (+16 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "contract_samples.py"
Cohesion: 0.23
Nodes (4): pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 12 - "schemas/analytics.py"
Cohesion: 0.17
Nodes (19): ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency, DriverPace (+11 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.12
Nodes (22): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), recorded_race_db() (+14 more)

### Community 19 - "ingest.py"
Cohesion: 0.15
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 20 - "package.json"
Cohesion: 0.06
Nodes (46): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, devDependencies (+38 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.07
Nodes (18): DeadLetterPublisher, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor, FakeStatus (+10 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "AssistantPanel.tsx"
Cohesion: 0.07
Nodes (46): ExampleItem, Persona, SavedAnswer, AskAboutThis(), Sparkle(), AssistantPanel(), onKeyDown(), send() (+38 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.11
Nodes (21): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+13 more)

### Community 25 - "ToolEnv"
Cohesion: 0.14
Nodes (14): declaration(), register(), Tool, ToolEnv, _after(), AnomalyArgs, RaceEventArgs, run_anomalies() (+6 more)

### Community 26 - "Broker and client configuration"
Cohesion: 0.50
Nodes (3): Broker and client configuration, Client settings (Phases 2 and 3), Local broker (`docker-compose.yml`)

### Community 27 - "Kafka topics"
Cohesion: 0.50
Nodes (3): Aiven (cloud, Phase 9), Kafka topics, Local (Docker Compose)

### Community 33 - "producer/app/main.py"
Cohesion: 0.11
Nodes (5): main(), Control, Pacer, ReplayEngine, ReplayPlan

### Community 34 - "RunRepository"
Cohesion: 0.14
Nodes (14): ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, new_run(), test_a_new_run_starts_and_a_second_active_run_is_refused(), test_a_restarting_worker_leaves_another_producers_active_run_alone() (+6 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.07
Nodes (25): Fetcher, query_time(), session_windows(), Source, fill_missing(), parse_timestamp(), quality_flags(), at() (+17 more)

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
Cohesion: 0.22
Nodes (20): BatchProcessor, pool(), car_events(), event(), load(), messages(), reference_events(), seeded() (+12 more)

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
Nodes (39): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), OrderEntry, WeatherNow, DOT, PipelineStatus(), Row(), Tone, DriverChip() (+31 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.13
Nodes (25): execute(), done(), call(), error(), test_a_lap_beyond_the_race_is_an_error_result(), test_a_lap_range_uses_its_clean_laps(), test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags(), test_analyze_lap_reports_one_lap_without_its_trace() (+17 more)

### Community 51 - "backend/app/main.py"
Cohesion: 0.08
Nodes (9): _age(), health(), create_app(), envelope(), install(), _api_error(), _http(), _unexpected() (+1 more)

### Community 52 - "RacePeriod"
Cohesion: 0.07
Nodes (49): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), _median() (+41 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.09
Nodes (18): EvalQuota, Caps, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota (+10 more)

### Community 54 - "consumer_worker.py"
Cohesion: 0.13
Nodes (5): ConsumerSettings, ConsumerWorker, DatabaseUnavailable, main(), Message

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.07
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.16
Nodes (24): answer(), calls(), loop(), Model, Quota, test_a_blocked_response_is_reported_not_shown(), test_a_daily_429_on_the_primary_restarts_the_question_on_the_fallback(), test_a_long_per_minute_wait_is_not_made_inside_a_request() (+16 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "preferences.tsx"
Cohesion: 0.06
Nodes (42): App(), SETTLE_MS, queryClient, asPersona(), asTheme(), deviceTheme(), PreferencesContext, PreferencesProvider() (+34 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "agent_loop.py"
Cohesion: 0.15
Nodes (10): intent_of(), LoopResult, _problem_message(), first_message(), regrounding_message(), system_prompt(), test_an_unknown_persona_is_refused(), test_each_persona_gets_the_shared_rules_and_its_own_style() (+2 more)

### Community 61 - "analysis.py"
Cohesion: 0.17
Nodes (15): _brief(), _channel_lap(), _channel_tool(), run(), ChannelArgs, CompareArgs, _faster(), LapArgs (+7 more)

### Community 64 - "json"
Cohesion: 0.14
Nodes (17): classify_error(), http_options(), QuotaExceeded, APITimeoutError, body_429(), FakeHttpError, test_a_429_without_details_is_treated_as_per_minute_with_its_message_delay(), test_a_daily_quota_429_is_terminal_for_the_day() (+9 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.13
Nodes (23): ClassifiedLap, CheckpointState, ConsumerState, Driver, FastestLap, Lap, OrderEntry, PeriodSpan (+15 more)

### Community 68 - "test_auth.py"
Cohesion: 0.09
Nodes (13): RateLimiter, hash_password(), main(), verify_password(), test_admin_access_is_unavailable_when_it_is_not_configured(), Clock, test_a_malformed_hash_never_verifies(), test_a_password_verifies_against_its_hash_and_nothing_else() (+5 more)

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "reads.py"
Cohesion: 0.18
Nodes (17): get_drivers(), get_results(), get_session(), list_sessions(), drivers(), lap_window(), list_sessions(), race_control_messages() (+9 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.07
Nodes (47): fastest_lap(), _is_continuation(), lap_times(), _laps_by_driver(), laps_completed_at(), latest_message(), OrderRow, _parse() (+39 more)

### Community 72 - "analytics_service.py"
Cohesion: 0.16
Nodes (14): _context(), driver_comparison(), lap_analysis(), race_events_endpoint(), get_laps(), classify(), completeness_map(), lap_input() (+6 more)

### Community 73 - "AnswerView.tsx"
Cohesion: 0.14
Nodes (18): AnswerView(), Chevron(), evidenceOf(), Fold(), PERSONA_LABELS, TOOL_LABELS, toolLabel(), Block (+10 more)

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.07
Nodes (42): Task 9: The shell (header, race strip, lap slider, race moment), AiAnswer, AiExamples, AiQuery, Driver, FastestLap, Grounding, Health (+34 more)

### Community 76 - "telemetry.py"
Cohesion: 0.18
Nodes (8): lttb_indices(), get_telemetry(), _without_placeholders(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "dev.py"
Cohesion: 0.24
Nodes (15): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), command(), down(), env_file_value() (+7 more)

### Community 78 - "test_replay_engine.py"
Cohesion: 0.10
Nodes (15): TokenBucket, car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind() (+7 more)

### Community 80 - "numpy"
Cohesion: 0.12
Nodes (21): _clean_floats(), standing_limitations(), lap_report(), _max(), stint_summary(), LapClass, brake_onsets(), consistency() (+13 more)

### Community 81 - "test_distance.py"
Cohesion: 0.14
Nodes (24): align(), braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace, _on_grid() (+16 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.15
Nodes (20): answer(), api(), app_and_model(), ask(), calls(), test_a_bad_persona_page_or_lap_is_refused(), test_a_blocked_answer_comes_back_as_a_message(), test_a_cached_answer_does_not_use_an_hourly_question() (+12 more)

### Community 83 - "browser_check.py"
Cohesion: 0.13
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.18
Nodes (9): KnowledgeArgs, KnowledgeTopic, load_topic(), test_each_persona_features_one_question_per_segment_for_any_session(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence() (+1 more)

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "RunningOrderCard.test.tsx"
Cohesion: 0.16
Nodes (15): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, ApiError, apiGet(), apiPost(), Params, readBody(), shouldRetry(), Page (+7 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.17
Nodes (17): asserts_fault(), Golden, Score, score(), select(), summary(), golden(), test_a_correct_answer_with_the_right_tool_passes() (+9 more)

### Community 88 - "dev.py"
Cohesion: 0.12
Nodes (8): fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable, write_json()

### Community 89 - "auth/admin.py"
Cohesion: 0.09
Nodes (17): auth_settings(), AuthSettings, not_configured(), require_admin(), create_token(), InvalidToken, verify_token(), login() (+9 more)

### Community 90 - "test_control_plane.py"
Cohesion: 0.23
Nodes (8): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_oldest_pending_command_is_handled_first_and_its_result_recorded(), test_stale_commands_expire_and_are_never_executed()

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "compute_state"
Cohesion: 0.18
Nodes (5): get_state(), compute_state(), race_state(), acronym(), entry()

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (17): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict() (+9 more)

### Community 94 - "detector.py"
Cohesion: 0.14
Nodes (13): AlignedPair, segments(), detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row() (+5 more)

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

### Community 99 - "ui.test.tsx"
Cohesion: 0.19
Nodes (14): AppShell(), place(), RaceStrip(), ErrorState(), Option, Props, SegmentedControl(), onKeyDown() (+6 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "test_api_reads.py"
Cohesion: 0.12
Nodes (9): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404(), test_unknown_paths_use_the_error_envelope() (+1 more)

### Community 104 - "uuid"
Cohesion: 0.38
Nodes (9): make_worker(), outcome(), send(), test_a_second_start_is_rejected_while_a_replay_is_active_and_stop_ends_it(), test_a_start_command_runs_a_replay_to_completion(), test_invalid_start_arguments_are_rejected_with_the_reason(), test_pause_resume_and_stop_are_rejected_when_nothing_is_running(), test_resume_restarts_an_interrupted_run_from_its_checkpoint() (+1 more)

### Community 105 - "execute_run"
Cohesion: 0.20
Nodes (13): execute_run(), RunOutcome, start_run(), anomalies(), detected(), query(), race(), test_a_failed_run_is_recorded_and_keeps_the_previous_results() (+5 more)

### Community 106 - "check"
Cohesion: 0.22
Nodes (12): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_an_answer_built_from_tool_numbers_is_verified(), test_an_answer_without_numbers_is_trivially_verified() (+4 more)

### Community 107 - "resolve_driver"
Cohesion: 0.11
Nodes (14): AiContext, build_context(), context_block(), DriverRefError, _norm(), resolve_driver(), RosterEntry, _viewing() (+6 more)

### Community 108 - "controllers/anomalies.py"
Cohesion: 0.16
Nodes (7): get_anomaly(), _item(), list_anomalies(), _age(), replay_status(), Anomaly, AnomalyList

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.14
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

### Community 115 - "Verification notes"
Cohesion: 0.20
Nodes (10): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures, 7. Still to verify, 8. Render fit test (Phase 3, 2026-11-29) (+2 more)

### Community 116 - "synthetic_race.py"
Cohesion: 0.23
Nodes (9): _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race(), seed() (+1 more)

### Community 118 - "verification-notes.md"
Cohesion: 0.14
Nodes (9): How a replay works, Modes, Producer, Settings, Tests, Data source, F1 Telemetry Intelligence Platform, Layout (+1 more)

### Community 119 - "lookup_knowledge"
Cohesion: 0.13
Nodes (15): lookup_knowledge(), 13. Race state (Phase 8 slice 1, 2026-12-01), 6. Spec changes from this phase, 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database) (+7 more)

### Community 120 - "Frontend"
Cohesion: 0.33
Nodes (6): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters

### Community 121 - "schemas/events.py"
Cohesion: 0.22
Nodes (10): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+2 more)

### Community 122 - "service.py"
Cohesion: 0.09
Nodes (18): main(), Example, generate(), main(), GeminiClient, ModelClient, AiSettings, answer_question() (+10 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.13
Nodes (10): saved_examples(), examples(), query(), AiAnswer, AiExamples, AiQuery, ExampleItem, Grounding (+2 more)

### Community 132 - "json"
Cohesion: 0.26
Nodes (8): validate_event(), mutated(), sample(), test_a_classification_row_from_another_kind_of_session_is_accepted(), test_every_contract_sample_is_accepted(), test_malformed_events_are_rejected(), test_payload_is_parsed_into_the_model_for_its_type(), test_unknown_payload_fields_are_kept_for_forward_compatibility()

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.21
Nodes (6): clean_log(), client(), db(), log_row(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona()

### Community 134 - "race.py"
Cohesion: 0.29
Nodes (8): compact(), _blue_flag(), RaceControlArgs, RaceResultArgs, run_control(), run_order(), run_result(), RunningOrderArgs

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.20
Nodes (6): complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "AgentLoop"
Cohesion: 0.18
Nodes (8): AgentLoop, QuotaStore, ToolOutcome, test_parallel_calls_run_concurrently_and_return_in_call_order(), run(), test_the_loop_sends_the_persona_prompt(), tool(), run()

### Community 137 - "comparison.py"
Cohesion: 0.36
Nodes (7): compare(), lap_conditions(), LapInput, _limitations(), _sub(), _summary(), _when()

### Community 138 - "cars_in"
Cohesion: 0.24
Nodes (4): cars_in(), message_kind(), test_cars_named_in_a_message(), test_message_kinds()

### Community 139 - "test_anomaly_cli.py"
Cohesion: 0.24
Nodes (6): main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 140 - "test_anomaly_detector.py"
Cohesion: 0.27
Nodes (7): laps_with(), one(), test_a_braking_onset_shift_names_its_zone(), test_a_speed_deficit_has_its_distance_and_time_range_and_the_baseline_segment(), test_an_rpm_anomaly_has_its_gear_samples_and_time(), test_each_injected_change_is_found_on_its_lap(), test_lap_level_anomalies_span_their_lap()

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.18
Nodes (11): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 6. Backend additions (only what the slices need), 7. Assistant scope per persona (+3 more)

### Community 142 - "useUrlState"
Cohesion: 0.33
Nodes (6): parseDrivers(), positiveInt(), UrlState, useUpdateSearch(), useUrlState(), Harness()

### Community 143 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 145 - "Review Focus"
Cohesion: 0.25
Nodes (7): test_a_session_without_laps_answers_lap_zero(), Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 11: The assistant panel, Task 12: Browser check, saved examples, docs, Task 8: Base components and formats

### Community 147 - "5. Decisions taken with the owner"
Cohesion: 0.25
Nodes (8): 5.1 Personas, 5.2 Themes, 5.3 The race at a moment, 5.4 Header, 5.5 Results and running order, 5.6 Pages, 5.7 Insight features (all four groups agreed), 5. Decisions taken with the owner

### Community 148 - "parse_turn"
Cohesion: 0.43
Nodes (4): ModelTurn, parse_turn(), test_function_calls_are_listed_and_the_steps_kept_unchanged(), test_the_answer_text_is_joined_from_model_output()

### Community 151 - "7. Producer"
Cohesion: 0.40
Nodes (5): 7.1 Replay workflow, 7.2 Run statuses, 7.3 Control through the database, 7.4 Three positions, never conflated, 7. Producer

## Knowledge Gaps
- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Review Focus` connect `Review Focus` to `reads.py`, `test_race_state.py`, `types.ts`, `Overview.tsx`, `RunningOrderCard.test.tsx`, `test_ai_golden.py`, `ToolEnv`, `service.py`, `agent_loop.py`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Task 7: Tokens, preferences (theme and persona), URL state, API client and types` connect `RunningOrderCard.test.tsx` to `Review Focus`, `preferences.tsx`, `types.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `test_a_session_without_laps_answers_lap_zero()` connect `Review Focus` to `psycopg`, `test_api_state.py`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._