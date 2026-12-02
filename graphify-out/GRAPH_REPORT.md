# Graph Report - F1-BUDDY  (2026-12-02)

## Corpus Check
- 328 files · ~361,173 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 3396 nodes · 8622 edges · 154 communities (120 shown, 34 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 439 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d8625434`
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
- schemas/events.py
- package.json
- test_consumer_worker.py
- kafka-init
- AssistantPanel.tsx
- LapSlider.tsx
- analysis.py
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
- test_ai_llm_client.py
- jobs
- Challenges
- test_ai_tools.py
- errors.py
- test_laps.py
- test_ai_quota.py
- useDashboard
- test_anomaly_methods.py
- test_ai_loop.py
- Apple HIG UI Pattern Examples
- Harness
- kafka-init
- takeaways.py
- api-fixtures.ts
- Modal
- Worker
- controllers/analytics.py
- backend-integration
- api.py
- uuid
- compilerOptions
- sessions.py
- test_race_state.py
- test_ai_streaming.py
- BehindThisAnswer.tsx
- healthcheck
- types.ts
- telemetry.py
- dev.py
- test_api_anomalies.py
- circuit.py
- numpy
- test_distance.py
- test_api_ai.py
- browser_check.py
- re
- message_handler.py
- RacePeriod
- test_ai_golden.py
- test_anomaly_detector.py
- auth/admin.py
- load_context
- postgres
- typing
- test_api_anomalies.py
- record_fixtures.py
- corners.py
- service.py
- Page Layout Patterns
- SpeedChart.tsx
- client.ts
- Loading States
- psycopg_pool
- client_ip
- CommandQueue
- check
- context_block
- controllers/admin.py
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
- lap_times
- reads.py
- examples.py
- controllers/ai.py
- test_race_progress.py
- test_api_ai_examples.py
- OverloadMemory
- repositories/anomalies.py
- agent_loop.py
- backend/app/main.py
- Review Focus
- test_api_overview.py
- EvalQuota
- Phase 8 design: the dashboard, two personas and the race engineer panel
- Header.tsx
- health.py
- QuotaStore
- Review Focus
- FakeKafkaMessage
- RaceMoment
- race_events.py
- Backend
- repositories/__init__.py
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `useDashboard()` - 46 edges
2. `RacePeriod` - 41 edges
3. `Model` - 34 edges
4. `answer_question()` - 33 edges
5. `loop()` - 33 edges
6. `vitest` - 33 edges
7. `react` - 33 edges
8. `ToolEnv` - 32 edges
9. `RunRepository` - 29 edges
10. `Card()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Task 10: "Ask about this" on every card` --references--> `CardId`  [INFERRED]
  docs/superpowers/plans/2026-12-02-phase8-ai-assistant-slice.md → frontend/src/api/types.ts
- `Task 6: Takeaways card and Result card` --references--> `ResultCard()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-phase8-slice2a-fan-overview.md → frontend/src/components/overview/ResultCard.tsx
- `Task 8: Base components and formats` --references--> `formatLapTime()`  [INFERRED]
  docs/superpowers/plans/2026-11-30-phase8-slice1-frame.md → frontend/src/utils/format.ts
- `11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)` --references--> `choose_model()`  [INFERRED]
  docs/verification-notes.md → backend/app/ai/quota.py
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py

## Import Cycles
- None detected.

## Communities (154 total, 34 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.11
Nodes (19): Accessibility Requirements, Additional Resources, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Color Contrast, Core Design Principles, Default Behavior (+11 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.04
Nodes (46): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+38 more)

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
Cohesion: 0.14
Nodes (21): canonical_json(), make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes(), test_event_id_does_not_depend_on_key_order(), test_event_id_follows_the_spec_definition(), test_event_id_includes_the_event_type() (+13 more)

### Community 9 - "producer/app/main.py"
Cohesion: 0.09
Nodes (8): Command, Settings, JsonFormatter, main(), StartArgs, effective_speed(), _Stopped, test_requested_speed_is_clamped_to_the_publish_cap()

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "contract_samples.py"
Cohesion: 0.12
Nodes (7): pick_records(), write_samples(), build_event(), Envelope, EventType, test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 12 - "schemas/analytics.py"
Cohesion: 0.17
Nodes (19): ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency, DriverPace (+11 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.11
Nodes (21): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), recorded_race_db() (+13 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.13
Nodes (18): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+10 more)

### Community 20 - "package.json"
Cohesion: 0.05
Nodes (52): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, devDependencies (+44 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.08
Nodes (18): DatabaseUnavailable, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor, FakeStatus (+10 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "AssistantPanel.tsx"
Cohesion: 0.07
Nodes (45): Task 11: The assistant panel, Task 9: Full-page Assistant, shared conversation components, navigation, ExampleItem, HistoryTurn, Persona, SavedAnswer, App(), Frame() (+37 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.13
Nodes (19): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+11 more)

### Community 25 - "analysis.py"
Cohesion: 0.08
Nodes (34): _brief(), _channel_lap(), _channel_tool(), run(), ChannelArgs, CompareArgs, _faster(), LapArgs (+26 more)

### Community 26 - "Broker and client configuration"
Cohesion: 0.50
Nodes (3): Broker and client configuration, Client settings (Phases 2 and 3), Local broker (`docker-compose.yml`)

### Community 27 - "Kafka topics"
Cohesion: 0.50
Nodes (3): Aiven (cloud, Phase 9), Kafka topics, Local (Docker Compose)

### Community 33 - "producer/app/main.py"
Cohesion: 0.10
Nodes (5): Control, Pacer, ReplayEngine, TokenBucket, test_token_bucket_holds_publishing_to_the_rate_cap()

### Community 34 - "RunRepository"
Cohesion: 0.14
Nodes (14): ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, new_run(), test_a_new_run_starts_and_a_second_active_run_is_refused(), test_a_restarting_worker_leaves_another_producers_active_run_alone() (+6 more)

### Community 35 - "test_normalizer.py"
Cohesion: 0.07
Nodes (25): Fetcher, query_time(), session_windows(), Source, fill_missing(), parse_timestamp(), quality_flags(), at() (+17 more)

### Community 36 - "test_api_analytics.py"
Cohesion: 0.11
Nodes (16): client(), get(), test_clean_only_returns_just_the_clean_laps(), test_comparisons_that_cannot_be_made_say_why(), test_every_lap_carries_its_classification(), test_fastest_clean_picks_each_drivers_best_clean_lap(), test_lap_analysis_measures_one_lap(), test_lap_analysis_reports_the_stints_clean_lap_trend() (+8 more)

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
Cohesion: 0.10
Nodes (31): BatchProcessor, Message, pool(), car_events(), event(), load(), messages(), reference_events() (+23 more)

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

### Community 47 - "test_ai_llm_client.py"
Cohesion: 0.10
Nodes (24): classify_error(), http_options(), ModelTurn, ModelUnavailable, parse_turn(), QuotaExceeded, APITimeoutError, body_429() (+16 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.12
Nodes (28): call(), error(), test_a_chosen_driver_gets_ranks_and_gaps_to_the_field_best(), test_a_lap_beyond_the_race_is_an_error_result(), test_a_lap_range_uses_its_clean_laps(), test_a_lap_without_a_driver_is_refused(), test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags(), test_analyze_lap_reports_one_lap_without_its_trace() (+20 more)

### Community 51 - "errors.py"
Cohesion: 0.18
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "test_laps.py"
Cohesion: 0.10
Nodes (32): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), load() (+24 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.21
Nodes (11): choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), test_a_daily_429_switches_to_the_fallback_until_the_pacific_reset(), test_another_model_can_be_asked_for_when_one_is_overloaded(), test_calls_and_tokens_are_counted_per_model_and_day() (+3 more)

### Community 54 - "useDashboard"
Cohesion: 0.07
Nodes (100): Task 9: The shell (header, race strip, lap slider, race moment), Task 5: Frontend data, persona split and linked selection, Task 7: Position chart and Gap chart, Task 8: Tyre strategy and Sector heat map, Task 9: Race story, Teammate battles, Highlights, apiGet(), ProgressDriver, ProgressPoint (+92 more)

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.08
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.12
Nodes (39): execute(), done(), ToolOutcome, answer(), calls(), fake_clock(), loop(), Model (+31 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "takeaways.py"
Cohesion: 0.14
Nodes (21): _classified(), _closest_teammates(), _count(), display_name(), _engineer(), _fan(), _finish_lap(), _item() (+13 more)

### Community 61 - "api-fixtures.ts"
Cohesion: 0.04
Nodes (88): AiAnswer, AiExamples, AnswerTrace, RaceProgress, RaceStory, Sectors, Takeaways, asPersona() (+80 more)

### Community 64 - "controllers/analytics.py"
Cohesion: 0.14
Nodes (15): detect_session(), _round(), _row(), _segment(), _context(), driver_comparison(), lap_analysis(), race_events_endpoint() (+7 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.08
Nodes (34): CheckpointState, ConsumerState, Driver, Evidence, FastestLap, Lap, OrderEntry, PeriodSpan (+26 more)

### Community 68 - "uuid"
Cohesion: 0.12
Nodes (21): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_restarted_run_continues_after_its_checkpoint() (+13 more)

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "sessions.py"
Cohesion: 0.18
Nodes (12): get_drivers(), get_laps(), get_race_progress(), get_results(), get_sectors(), get_session(), get_state(), get_story() (+4 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.09
Nodes (41): fastest_lap(), is_continuation(), _laps_by_driver(), laps_completed_at(), latest_message(), OrderRow, _parse(), race_start() (+33 more)

### Community 72 - "test_ai_streaming.py"
Cohesion: 0.15
Nodes (15): _error_frame(), sse(), start_stream(), frames(), parse(), test_a_failure_after_steps_becomes_an_error_frame(), test_a_frame_is_an_event_line_and_a_json_data_line(), test_a_quiet_wait_sends_keepalive_comments() (+7 more)

### Community 73 - "BehindThisAnswer.tsx"
Cohesion: 0.07
Nodes (51): Task 8: "Behind this answer" and live progress, CardId, ProgressEvent, StepName, TimelineStep, AnswerView(), Chevron(), Fold() (+43 more)

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.06
Nodes (52): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), AiQuery, Evidence, FastestLap, Grounding, Health, Lap, OrderEntry (+44 more)

### Community 76 - "telemetry.py"
Cohesion: 0.16
Nodes (8): lttb_indices(), get_telemetry(), _without_placeholders(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "dev.py"
Cohesion: 0.15
Nodes (18): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), cloud_env(), command(), down() (+10 more)

### Community 78 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (17): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict() (+9 more)

### Community 79 - "circuit.py"
Cohesion: 0.11
Nodes (20): BenchmarkArgs, ProfileArgs, _rank(), run_benchmark(), run_profile(), circuit_profile(), full_throttle_stretches(), speed_class() (+12 more)

### Community 80 - "numpy"
Cohesion: 0.10
Nodes (28): _clean_floats(), compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary() (+20 more)

### Community 81 - "test_distance.py"
Cohesion: 0.09
Nodes (32): align(), AlignedPair, braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace (+24 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.10
Nodes (35): answer(), api(), app_and_model(), ask(), calls(), Model, frames(), stream() (+27 more)

### Community 83 - "browser_check.py"
Cohesion: 0.13
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.24
Nodes (9): KnowledgeArgs, KnowledgeTopic, load_topic(), test_each_persona_features_one_question_per_segment_for_any_session(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence() (+1 more)

### Community 85 - "message_handler.py"
Cohesion: 0.14
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 86 - "RacePeriod"
Cohesion: 0.23
Nodes (13): derive_race_periods(), close(), RacePeriod, _texts(), ts(), message(), periods(), test_a_local_track_clear_does_not_end_a_safety_car_before_it_comes_in() (+5 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.10
Nodes (27): build_context(), _display_name(), main(), asserts_fault(), Golden, Score, score(), select() (+19 more)

### Community 88 - "test_anomaly_detector.py"
Cohesion: 0.15
Nodes (20): execute_run(), start_run(), test_anomalies_come_from_the_stored_results(), anomalies(), detected(), laps_with(), one(), query() (+12 more)

### Community 89 - "auth/admin.py"
Cohesion: 0.13
Nodes (8): auth_settings(), AuthSettings, not_configured(), require_admin(), login(), ApiError, run(), run()

### Community 90 - "load_context"
Cohesion: 0.13
Nodes (14): session_results(), load_context(), key_takeaways(), _official_order(), race_progress(), race_state(), acronym(), entry() (+6 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "typing"
Cohesion: 0.11
Nodes (3): get_anomaly(), _item(), list_anomalies()

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.09
Nodes (18): hash_password(), main(), verify_password(), create_token(), InvalidToken, verify_token(), test_admin_access_is_unavailable_when_it_is_not_configured(), test_login_returns_a_bearer_token_for_one_hour() (+10 more)

### Community 94 - "record_fixtures.py"
Cohesion: 0.12
Nodes (8): fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable, write_json()

### Community 95 - "corners.py"
Cohesion: 0.18
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "service.py"
Cohesion: 0.22
Nodes (8): ModelClient, Caps, answer_question(), _cache_key(), _cached(), _evidence_and_limitations(), _log(), _response()

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "SpeedChart.tsx"
Cohesion: 0.14
Nodes (21): Telemetry, DOT, PipelineStatus(), Row(), Tone, AXIS_LINE, Props, SPEED_TICKS (+13 more)

### Community 99 - "client.ts"
Cohesion: 0.11
Nodes (20): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, Task 7: Frontend API layer: types, SSE client and assistant state, ApiError, apiPost(), apiStream(), handle(), Params, parseFrame() (+12 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "psycopg_pool"
Cohesion: 0.15
Nodes (7): RunActive, main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 104 - "client_ip"
Cohesion: 0.32
Nodes (7): client_ip(), make_request(), test_a_configured_header_that_is_missing_falls_back_to_the_socket_address(), test_a_list_valued_header_uses_its_first_address(), test_no_socket_address_and_no_header_gives_unknown(), test_the_configured_header_wins_over_the_socket_address(), test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers()

### Community 105 - "CommandQueue"
Cohesion: 0.20
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 106 - "check"
Cohesion: 0.22
Nodes (12): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_an_answer_built_from_tool_numbers_is_verified(), test_an_answer_without_numbers_is_trivially_verified() (+4 more)

### Community 107 - "context_block"
Cohesion: 0.10
Nodes (18): AiContext, context_block(), DriverRefError, _norm(), resolve_driver(), RosterEntry, _viewing(), any_of() (+10 more)

### Community 108 - "controllers/admin.py"
Cohesion: 0.19
Nodes (8): run_anomaly_detection(), AccessToken, Anomaly, AnomalyList, DetectionRequest, DetectionRun, DetectionStarted, LoginRequest

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.06
Nodes (17): ConsumerSettings, consumer_config(), ConsumerWorker, main(), DeadLetterPublisher, ConsumerStatusStore, configure_logging(), JsonFormatter (+9 more)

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
Nodes (17): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters, How a replay works, Modes (+9 more)

### Community 119 - "lookup_knowledge"
Cohesion: 0.07
Nodes (28): lookup_knowledge(), race_situation(), 10. Anomaly detection on the full race (Phase 6, 2026-11-30), 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 13. Race state (Phase 8 slice 1, 2026-12-01), 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race (+20 more)

### Community 120 - "lap_times"
Cohesion: 0.10
Nodes (21): cars_in(), message_kind(), lap_times(), _acronym(), lap_time_text(), laps_word(), _moment(), race_story() (+13 more)

### Community 121 - "reads.py"
Cohesion: 0.31
Nodes (10): drivers(), lap_window(), list_sessions(), race_control_messages(), replay_status(), _rows(), session_detail(), telemetry() (+2 more)

### Community 122 - "examples.py"
Cohesion: 0.15
Nodes (10): _brief(), Example, generate(), main(), saved_examples(), GeminiClient, AiSettings, ip_hasher() (+2 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.12
Nodes (16): _answer(), examples(), query(), query_stream(), session_exists(), AiAnswer, AiExamples, AiQuery (+8 more)

### Community 132 - "test_race_progress.py"
Cohesion: 0.13
Nodes (14): progress_points(), stint_bars(), st(), test_a_pit_lane_pass_merges_into_one_bar(), test_a_used_set_fitted_at_a_real_stop_keeps_its_age(), test_points_stop_when_a_car_retires(), test_progress_follows_only_the_laps_stored(), After that (cut scope, by Wednesday night) (+6 more)

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.19
Nodes (9): normalise(), clean_log(), client(), db(), log_row(), test_a_saved_example_brings_its_tools_checks_and_trace(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona() (+1 more)

### Community 134 - "OverloadMemory"
Cohesion: 0.19
Nodes (5): DbQuota, OverloadMemory, Clock, test_after_an_overload_questions_go_straight_to_the_other_model_for_five_minutes(), test_if_both_models_were_overloaded_the_primary_is_tried_rather_than_nothing()

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.19
Nodes (7): run_anomalies(), complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "agent_loop.py"
Cohesion: 0.11
Nodes (15): AgentLoop, intent_of(), LoopResult, _problem_message(), first_message(), regrounding_message(), system_prompt(), test_a_long_earlier_answer_is_cut_to_1200_characters() (+7 more)

### Community 138 - "Review Focus"
Cohesion: 0.20
Nodes (9): test_numbers_only_in_the_history_are_not_grounded(), Global Constraints, Phase 8 · AI Assistant Slice Implementation Plan, Review Focus, Task 10: "Ask about this" on every card, Task 11: Browser check and docs, Task 1: Loop timeline and live step events, Task 2: The service records and returns the trace (live, cached and saved answers) (+1 more)

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.10
Nodes (19): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 5.1 Personas, 5.2 Themes (+11 more)

### Community 142 - "Header.tsx"
Cohesion: 0.09
Nodes (30): Driver, Sparkle(), AppShell(), Header(), ICON, Moon(), PERSONAS, sessionLabel() (+22 more)

### Community 145 - "Review Focus"
Cohesion: 0.29
Nodes (6): test_a_session_without_laps_answers_lap_zero(), Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 12: Browser check, saved examples, docs, Task 8: Base components and formats

### Community 149 - "race_events.py"
Cohesion: 0.46
Nodes (3): _median(), race_events(), _when()

### Community 156 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 165 - "vercel.json"
Cohesion: 0.50
Nodes (3): framework, rewrites, $schema

## Knowledge Gaps
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Review Focus` connect `Review Focus` to `client.ts`, `test_race_state.py`, `agent_loop.py`, `types.ts`, `test_ai_golden.py`, `AssistantPanel.tsx`, `useDashboard`, `analysis.py`, `examples.py`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Review Focus` connect `Review Focus` to `client.ts`, `agent_loop.py`, `BehindThisAnswer.tsx`, `circuit.py`, `test_api_ai.py`, `AssistantPanel.tsx`, `test_ai_golden.py`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.041666666666666664 - nodes in this community are weakly interconnected._
- **Why does `Task 7: Tokens, preferences (theme and persona), URL state, API client and types` connect `client.ts` to `Review Focus`, `Header.tsx`, `api-fixtures.ts`, `useDashboard`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._