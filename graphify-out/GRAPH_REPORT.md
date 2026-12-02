# Graph Report - F1-BUDDY  (2026-12-02)

## Corpus Check
- 303 files · ~335,979 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 3157 nodes · 7835 edges · 160 communities (134 shown, 26 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 389 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `09d973a9`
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
- StartArgs
- with
- contract_samples.py
- schemas/analytics.py
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- psycopg
- json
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
- RunningOrderCard.tsx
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
- PreferencesProvider
- kafka-init
- takeaways.py
- vitest
- Modal
- Worker
- controllers/analytics.py
- backend-integration
- api.py
- test_worker.py
- compilerOptions
- not_found
- test_race_state.py
- test_comparison.py
- Markdown.tsx
- healthcheck
- types.ts
- telemetry.py
- dev.py
- test_replay_engine.py
- sectors.py
- numpy
- test_distance.py
- test_api_ai.py
- browser_check.py
- re
- scripts
- RacePeriod
- test_ai_golden.py
- test_anomaly_detector.py
- auth/admin.py
- key_takeaways
- postgres
- typing
- test_api_anomalies.py
- detector.py
- corners.py
- api-fixtures.ts
- Page Layout Patterns
- preferences.tsx
- EngineerOverview.tsx
- Loading States
- test_api_reads.py
- client_ip
- CommandQueue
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
- lap_times
- teamColour
- service.py
- controllers/ai.py
- test_race_progress.py
- test_api_ai_examples.py
- cars_in
- repositories/anomalies.py
- agent_loop.py
- comparison.py
- track_status
- test_api_overview.py
- Verification notes
- Phase 8 design: the dashboard, two personas and the race engineer panel
- Header.tsx
- 9. Analytics engine (deterministic Python, numpy)
- AssistantPanel.test.tsx
- Review Focus
- FakeKafkaMessage
- Handoff: Phase 8 after slice 2A
- 5. Decisions taken with the owner
- race_events.py
- Frontend
- 7. Producer
- dependencies
- app/events.py
- Backend
- repositories/__init__.py
- 4. Architecture
- 8. Database
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `useDashboard()` - 43 edges
2. `RacePeriod` - 39 edges
3. `answer_question()` - 31 edges
4. `ToolEnv` - 29 edges
5. `RunRepository` - 29 edges
6. `Skeleton()` - 28 edges
7. `vitest` - 28 edges
8. `react` - 28 edges
9. `BatchProcessor` - 27 edges
10. `not_found()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Task 6: Takeaways card and Result card` --references--> `ResultCard()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-phase8-slice2a-fan-overview.md → frontend/src/components/overview/ResultCard.tsx
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)` --references--> `choose_model()`  [INFERRED]
  docs/verification-notes.md → backend/app/ai/quota.py
- `12. Running order and the official result (Phase 8, 2026-11-30)` --references--> `session_results()`  [INFERRED]
  docs/verification-notes.md → backend/app/repositories/reads.py
- `Task 8: Base components and formats` --references--> `formatLapTime()`  [INFERRED]
  docs/superpowers/plans/2026-11-30-phase8-slice1-frame.md → frontend/src/utils/format.ts

## Import Cycles
- None detected.

## Communities (160 total, 26 thin omitted)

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
Cohesion: 0.17
Nodes (18): make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes(), test_event_id_does_not_depend_on_key_order(), test_event_id_follows_the_spec_definition(), test_event_id_includes_the_event_type(), test_event_serialises_to_plain_json() (+10 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "contract_samples.py"
Cohesion: 0.22
Nodes (4): pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 12 - "schemas/analytics.py"
Cohesion: 0.17
Nodes (19): ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency, DriverPace (+11 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.10
Nodes (24): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), synthetic_race_db() (+16 more)

### Community 19 - "json"
Cohesion: 0.07
Nodes (28): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+20 more)

### Community 20 - "package.json"
Cohesion: 0.08
Nodes (36): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+28 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.08
Nodes (18): DatabaseUnavailable, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor, FakeStatus (+10 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "AssistantPanel.tsx"
Cohesion: 0.06
Nodes (47): Task 11: The assistant panel, Task 5: Frontend data, persona split and linked selection, AiAnswer, ExampleItem, Persona, SavedAnswer, App(), AnswerView() (+39 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.09
Nodes (25): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+17 more)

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
Cohesion: 0.09
Nodes (7): Settings, JsonFormatter, main(), Control, effective_speed(), Pacer, ReplayEngine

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
Cohesion: 0.08
Nodes (19): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, _Stopped, FakeTime (+11 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.09
Nodes (25): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka (+17 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.20
Nodes (22): BatchProcessor, Message, pool(), recorded_race_db(), car_events(), event(), load(), messages() (+14 more)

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

### Community 47 - "RunningOrderCard.tsx"
Cohesion: 0.18
Nodes (17): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), acronym(), lapOf(), OrderTable(), Props, Row(), RunningOrderCard(), stops() (+9 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.08
Nodes (34): AiContext, build_context(), context_block(), _viewing(), main(), execute(), declarations(), call() (+26 more)

### Community 51 - "errors.py"
Cohesion: 0.12
Nodes (8): _age(), health(), envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "test_laps.py"
Cohesion: 0.22
Nodes (19): classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), at(), classify_ver() (+11 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.10
Nodes (16): EvalQuota, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota, Clock (+8 more)

### Community 54 - "useDashboard"
Cohesion: 0.10
Nodes (61): Task 7: Position chart and Gap chart, Task 8: Tyre strategy and Sector heat map, Task 9: Race story, Teammate battles, Highlights, DASH, isOut(), label(), lapTable(), Legend() (+53 more)

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.08
Nodes (36): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+28 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.05
Nodes (56): AgentLoop, QuotaStore, classify_error(), http_options(), ModelTurn, ModelUnavailable, parse_turn(), QuotaExceeded (+48 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "PreferencesProvider"
Cohesion: 0.10
Nodes (12): asPersona(), asTheme(), deviceTheme(), PreferencesProvider(), readStored(), subscribeDevice(), writeStored(), UrlState (+4 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "takeaways.py"
Cohesion: 0.13
Nodes (22): lap_time_text(), _classified(), _closest_teammates(), _count(), display_name(), _engineer(), _fan(), _finish_lap() (+14 more)

### Community 61 - "vitest"
Cohesion: 0.17
Nodes (20): follow(), routes, routes, Answer, LocationProbe(), renderApp(), Routes, stubApi() (+12 more)

### Community 63 - "Worker"
Cohesion: 0.25
Nodes (3): Command, Worker, ReplayPlan

### Community 64 - "controllers/analytics.py"
Cohesion: 0.18
Nodes (11): _context(), driver_comparison(), lap_analysis(), race_events_endpoint(), classify(), completeness_map(), lap_input(), _rows() (+3 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.09
Nodes (35): ClassifiedLap, CheckpointState, ConsumerState, Driver, Evidence, FastestLap, Lap, OrderEntry (+27 more)

### Community 68 - "test_worker.py"
Cohesion: 0.20
Nodes (12): car_rows(), FixtureFetcher, load(), make_worker(), outcome(), send(), test_a_second_start_is_rejected_while_a_replay_is_active_and_stop_ends_it(), test_a_start_command_runs_a_replay_to_completion() (+4 more)

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "not_found"
Cohesion: 0.11
Nodes (25): examples(), get_drivers(), get_laps(), get_race_progress(), get_results(), get_sectors(), get_session(), get_state() (+17 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.13
Nodes (25): fastest_lap(), OrderRow, real_stops(), running_order(), stints_by_driver(), tyre_on_lap(), lap(), s() (+17 more)

### Community 72 - "test_comparison.py"
Cohesion: 0.15
Nodes (12): select_laps(), load(), baku_classes(), cls(), laps_of(), test_fastest_clean_ignores_a_faster_lap_that_is_not_clean(), test_impossible_selections_explain_themselves(), test_median_clean_picks_the_lap_closest_to_each_drivers_median_in_the_range() (+4 more)

### Community 73 - "Markdown.tsx"
Cohesion: 0.36
Nodes (6): Block, blocksOf(), inline(), Markdown(), renderBlock(), startsBlock()

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.06
Nodes (50): AiExamples, AiQuery, FastestLap, Grounding, Health, Lap, OrderEntry, Provenance (+42 more)

### Community 76 - "telemetry.py"
Cohesion: 0.18
Nodes (8): lttb_indices(), get_telemetry(), _without_placeholders(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "dev.py"
Cohesion: 0.15
Nodes (18): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), cloud_env(), command(), down() (+10 more)

### Community 78 - "test_replay_engine.py"
Cohesion: 0.11
Nodes (13): TokenBucket, RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_locked_out_source_pauses_with_the_reason_and_is_retried_on_resume(), test_a_restarted_run_continues_after_its_checkpoint(), test_backfill_publishes_reference_then_every_sample_and_completes() (+5 more)

### Community 79 - "sectors.py"
Cohesion: 0.24
Nodes (6): racing_laps(), sector_summary(), lap(), test_racing_laps_leave_out_lap_one_pit_laps_and_neutralised_laps(), test_sector_summary_gives_best_median_top_speed_and_field_best(), test_top_speed_uses_every_lap_not_just_racing_laps()

### Community 80 - "numpy"
Cohesion: 0.12
Nodes (20): _clean_floats(), lap_report(), _max(), stint_summary(), LapClass, brake_onsets(), consistency(), full_throttle_share() (+12 more)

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
Cohesion: 0.26
Nodes (8): KnowledgeArgs, KnowledgeTopic, load_topic(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence(), test_no_topic_contains_a_number_that_could_pass_for_a_measurement()

### Community 85 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 86 - "RacePeriod"
Cohesion: 0.23
Nodes (13): derive_race_periods(), close(), RacePeriod, _texts(), ts(), message(), periods(), test_a_local_track_clear_does_not_end_a_safety_car_before_it_comes_in() (+5 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.17
Nodes (17): any_of(), asserts_fault(), Golden, Score, score(), select(), summary(), golden() (+9 more)

### Community 88 - "test_anomaly_detector.py"
Cohesion: 0.05
Nodes (35): execute_run(), RunActive, RunOutcome, start_run(), main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported() (+27 more)

### Community 89 - "auth/admin.py"
Cohesion: 0.11
Nodes (12): auth_settings(), AuthSettings, not_configured(), require_admin(), run_anomaly_detection(), login(), AccessToken, DetectionRequest (+4 more)

### Community 90 - "key_takeaways"
Cohesion: 0.18
Nodes (7): key_takeaways(), _official_order(), race_progress(), sectors(), story(), _story_parts(), _strongest_anomaly()

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "typing"
Cohesion: 0.09
Nodes (7): load_context(), compute_state(), race_state(), acronym(), entry(), Global Constraints, Phase 8 · Slice 2A (Overview data + Fan Overview) Implementation Plan

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.05
Nodes (35): hash_password(), main(), verify_password(), create_token(), InvalidToken, verify_token(), admin(), anomalies() (+27 more)

### Community 94 - "detector.py"
Cohesion: 0.16
Nodes (12): AlignedPair, detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row(), _scaled_distance() (+4 more)

### Community 95 - "corners.py"
Cohesion: 0.22
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "api-fixtures.ts"
Cohesion: 0.12
Nodes (16): aiAnswer, drivers, examplesFan, health, laps, raceProgress, raceState30, replayStatus (+8 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "preferences.tsx"
Cohesion: 0.10
Nodes (30): Evidence, ProgressDriver, ProgressPoint, Telemetry, Emphasised, AXIS_LINE, Props, SPEED_TICKS (+22 more)

### Community 99 - "EngineerOverview.tsx"
Cohesion: 0.11
Nodes (26): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, ApiError, apiGet(), apiPost(), Params, readBody(), shouldRetry(), Page (+18 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "test_api_reads.py"
Cohesion: 0.12
Nodes (10): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_replay_status_brings_producer_consumer_and_progress_together(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404() (+2 more)

### Community 104 - "client_ip"
Cohesion: 0.26
Nodes (7): client_ip(), make_request(), test_a_configured_header_that_is_missing_falls_back_to_the_socket_address(), test_a_list_valued_header_uses_its_first_address(), test_no_socket_address_and_no_header_gives_unknown(), test_the_configured_header_wins_over_the_socket_address(), test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers()

### Community 105 - "CommandQueue"
Cohesion: 0.21
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 106 - "check"
Cohesion: 0.22
Nodes (12): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_an_answer_built_from_tool_numbers_is_verified(), test_an_answer_without_numbers_is_trivially_verified() (+4 more)

### Community 107 - "resolve_driver"
Cohesion: 0.18
Nodes (8): DriverRefError, _norm(), resolve_driver(), RosterEntry, test_an_ambiguous_reference_asks_rather_than_guesses(), test_numbers_acronyms_and_names_resolve(), test_unknown_references_say_so(), test_each_persona_features_one_question_per_segment_for_any_session()

### Community 108 - "controllers/anomalies.py"
Cohesion: 0.36
Nodes (5): get_anomaly(), _item(), list_anomalies(), Anomaly, AnomalyList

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

### Community 117 - "test_api_state.py"
Cohesion: 0.12
Nodes (3): client(), test_a_session_without_laps_answers_lap_zero(), test_bad_moments_are_refused()

### Community 118 - "verification-notes.md"
Cohesion: 0.12
Nodes (10): How a replay works, Modes, Producer, Settings, Tests, Data source, F1 Telemetry Intelligence Platform, Layout (+2 more)

### Community 119 - "lookup_knowledge"
Cohesion: 0.13
Nodes (15): lookup_knowledge(), 13. Race state (Phase 8 slice 1, 2026-12-01), 6. Spec changes from this phase, 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database) (+7 more)

### Community 120 - "lap_times"
Cohesion: 0.13
Nodes (19): lap_times(), _laps_by_driver(), unfinished_laps(), _acronym(), laps_word(), _moment(), race_story(), acr() (+11 more)

### Community 121 - "teamColour"
Cohesion: 0.19
Nodes (13): Driver, acronym(), Classification(), gapText(), Podium(), DriverChip(), Props, acronym() (+5 more)

### Community 122 - "service.py"
Cohesion: 0.07
Nodes (20): Example, generate(), main(), saved_examples(), GeminiClient, ModelClient, Caps, AiSettings (+12 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.17
Nodes (8): query(), AiAnswer, AiExamples, AiQuery, ExampleItem, Grounding, SavedAnswer, ToolCall

### Community 132 - "test_race_progress.py"
Cohesion: 0.23
Nodes (8): progress_points(), stint_bars(), is_continuation(), st(), test_a_pit_lane_pass_merges_into_one_bar(), test_a_used_set_fitted_at_a_real_stop_keeps_its_age(), test_points_stop_when_a_car_retires(), test_progress_follows_only_the_laps_stored()

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.21
Nodes (6): clean_log(), client(), db(), log_row(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona()

### Community 134 - "cars_in"
Cohesion: 0.23
Nodes (5): cars_in(), message_kind(), test_cars_named_in_a_message(), test_message_kinds(), Task 3: Race story (moments in lap order)

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.19
Nodes (7): run_anomalies(), complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "agent_loop.py"
Cohesion: 0.16
Nodes (9): intent_of(), LoopResult, _problem_message(), first_message(), regrounding_message(), system_prompt(), test_an_unknown_persona_is_refused(), test_each_persona_gets_the_shared_rules_and_its_own_style() (+1 more)

### Community 137 - "comparison.py"
Cohesion: 0.20
Nodes (11): compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary(), _when() (+3 more)

### Community 138 - "track_status"
Cohesion: 0.32
Nodes (7): laps_completed_at(), latest_message(), _parse(), race_start(), track_status(), test_messages_may_carry_iso_dates(), test_messages_sharing_a_date_resolve_to_the_one_listed_last()

### Community 140 - "Verification notes"
Cohesion: 0.18
Nodes (11): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures, 7. Still to verify (+3 more)

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.18
Nodes (11): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 6. Backend additions (only what the slices need), 7. Assistant scope per persona (+3 more)

### Community 142 - "Header.tsx"
Cohesion: 0.13
Nodes (23): Task 9: The shell (header, race strip, lap slider, race moment), AskAboutThis(), Sparkle(), AppShell(), Header(), ICON, Moon(), PERSONAS (+15 more)

### Community 143 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 144 - "AssistantPanel.test.tsx"
Cohesion: 0.22
Nodes (8): apiError(), dockedPanel(), examplesEngineer, json(), older, routes, stubWidth(), twoRaces

### Community 145 - "Review Focus"
Cohesion: 0.22
Nodes (8): test_a_car_missing_its_latest_lap_is_not_called_retired(), Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 12: Browser check, saved examples, docs, Task 1: Race state at a lap (pure analytics), Task 6: Golden eval with persona and out-of-scope questions, Task 8: Base components and formats

### Community 147 - "Handoff: Phase 8 after slice 2A"
Cohesion: 0.25
Nodes (7): After that (cut scope, by Wednesday night), Done, Handoff: Phase 8 after slice 2A, Hard rules (owner), How to run things, Next: the AI assistant slice (top priority), Production (live since 2026-12-01)

### Community 148 - "5. Decisions taken with the owner"
Cohesion: 0.25
Nodes (8): 5.1 Personas, 5.2 Themes, 5.3 The race at a moment, 5.4 Header, 5.5 Results and running order, 5.6 Pages, 5.7 Insight features (all four groups agreed), 5. Decisions taken with the owner

### Community 149 - "race_events.py"
Cohesion: 0.52
Nodes (3): _median(), race_events(), _when()

### Community 150 - "Frontend"
Cohesion: 0.33
Nodes (6): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters

### Community 151 - "7. Producer"
Cohesion: 0.40
Nodes (5): 7.1 Replay workflow, 7.2 Run statuses, 7.3 Control through the database, 7.4 Three positions, never conflated, 7. Producer

### Community 153 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, react-dom (+1 more)

### Community 154 - "app/events.py"
Cohesion: 0.16
Nodes (6): build_event(), canonical_json(), Envelope, EventType, test_payload_can_be_the_normalised_record_while_the_id_hashes_the_raw_one(), test_the_official_classification_is_a_reference_event_without_a_timestamp()

### Community 156 - "Backend"
Cohesion: 0.20
Nodes (10): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Anomaly detection (spec §10), Backend, `GET /health`, Processes, Settings (+2 more)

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
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Review Focus` connect `Review Focus` to `EngineerOverview.tsx`, `not_found`, `agent_loop.py`, `Header.tsx`, `RunningOrderCard.tsx`, `test_api_state.py`, `AssistantPanel.tsx`, `analysis.py`, `service.py`?**
  _High betweenness centrality (0.192) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Task 7: Tokens, preferences (theme and persona), URL state, API client and types` connect `EngineerOverview.tsx` to `Review Focus`, `PreferencesProvider`, `vitest`, `preferences.tsx`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `test_a_session_without_laps_answers_lap_zero()` connect `test_api_state.py` to `Review Focus`, `psycopg`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `files` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._