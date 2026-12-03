# Graph Report - F1-BUDDY  (2026-12-03)

## Corpus Check
- 418 files · ~438,215 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 4102 nodes · 11289 edges · 191 communities (163 shown, 28 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 616 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `04dff833`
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
- Verification notes
- test_events.py
- replay_engine.py
- with
- Skeleton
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
- App.tsx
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
- Badge
- jobs
- Challenges
- test_ai_tools.py
- errors.py
- test_laps.py
- test_ai_quota.py
- GapChart.tsx
- test_anomaly_methods.py
- test_ai_loop.py
- Apple HIG UI Pattern Examples
- preferences.tsx
- kafka-init
- takeaways.py
- vitest
- Modal
- Worker
- detector.py
- backend-integration
- api.py
- uuid
- compilerOptions
- ErrorState
- test_race_state.py
- test_ai_streaming.py
- BehindThisAnswer.tsx
- healthcheck
- types.ts
- lttb_indices
- dev.py
- test_api_anomalies.py
- typing
- numpy
- test_distance.py
- test_api_ai.py
- browser_check.py
- re
- message_handler.py
- test_ai_llm_client.py
- test_ai_golden.py
- test_anomaly_detector.py
- ApiError
- load_context
- postgres
- trace.ts
- test_api_anomalies.py
- api-fixtures.ts
- corners.py
- ReplayStatusCard.tsx
- Page Layout Patterns
- queries.ts
- ReplayControlCard.tsx
- Loading States
- psycopg_pool
- session_cache.py
- backend/app/main.py
- CommandQueue
- LapClass
- test_comparison.py
- cut_session
- Component Patterns
- test_consumer_kafka.py
- Design System Specifications
- test_health.py
- SF Symbols Integration
- Form Design Patterns
- Deployment
- record_fixtures.py
- base.py
- test_api_ai_stream.py
- reads.py
- lap_times
- Global constraints
- typing
- controllers/ai.py
- test_race_progress.py
- test_api_ai_examples.py
- test_api_reads.py
- repositories/anomalies.py
- agent_loop.py
- prompts.py
- controllers/admin.py
- test_api_overview.py
- test_api_state.py
- Phase 8 design: the dashboard, two personas and the race engineer panel
- AnomalyFilters.tsx
- synthetic_race.py
- test_api_producer.py
- Review Focus
- Live demo redesign: new frame, Live mode, Compare (design)
- RaceMoment
- test_ai_context.py
- Conversation.tsx
- passwords.py
- main.tsx
- raceClock.test.ts
- AnswerView.tsx
- verification-notes.md
- AssistantPanel.test.tsx
- circuit_profile
- gemini.ts
- repositories/__init__.py
- 11. AI Race Engineer assistant
- 6. Kafka
- 9. Analytics engine (deterministic Python, numpy)
- Sidebar.tsx
- vercel.json
- StatusChip.test.tsx
- Review Focus
- AssistantPage.tsx
- AdminPage.test.tsx
- Handoff: Phase 8 after the AI assistant slice
- json
- RunningOrderCard.test.tsx
- resolve_driver
- Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan
- assistant.tsx
- tools/events.py
- FakeKafkaMessage
- Frontend Design
- 3. OpenF1 data on the MVP session: what the code must handle
- urlState.test.tsx
- Backend
- build_context
- parse_turn
- lap_numbers
- scripts
- ToolOutcome
- Frontend
- AnomaliesPage.test.tsx
- StartArgs
- Part B — Live mode backend (spec §7.4 "Assistant (backend)" and the `up_to_lap` endpoints)

## God Nodes (most connected - your core abstractions)
1. `useDashboard()` - 94 edges
2. `Card()` - 74 edges
3. `AskAboutThis()` - 65 edges
4. `Skeleton()` - 64 edges
5. `ErrorState()` - 63 edges
6. `retryFor()` - 62 edges
7. `Badge()` - 61 edges
8. `react` - 55 edges
9. `vitest` - 54 edges
10. `EmptyState()` - 50 edges

## Surprising Connections (you probably didn't know these)
- `Task B1: `cut_session` helper` --references--> `cut_session()`  [INFERRED]
  docs/superpowers/plans/2026-12-03-live-demo-redesign.md → backend/app/analytics/cutoff.py
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `Task 1: Pace endpoint (backend)` --references--> `test_pace_matches_the_classified_laps()`  [INFERRED]
  docs/superpowers/plans/2026-12-02-phase8-remaining-pages.md → backend/tests/integration/test_api_overview.py
- `Task 1: Pace endpoint (backend)` --references--> `test_pace_unknown_session_is_404()`  [INFERRED]
  docs/superpowers/plans/2026-12-02-phase8-remaining-pages.md → backend/tests/integration/test_api_overview.py
- `7.6 Compare page` --references--> `readableOn()`  [INFERRED]
  docs/superpowers/specs/2026-12-03-live-demo-redesign-design.md → frontend/src/utils/colour.ts

## Import Cycles
- None detected.

## Communities (191 total, 28 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.11
Nodes (19): Accessibility Requirements, Additional Resources, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Color Contrast, Core Design Principles, Default Behavior (+11 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.07
Nodes (29): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 16. Cloud deployment ($0, no payment card), 17. Testing requirements, 18. Repository structure and documentation (+21 more)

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

### Community 7 - "Verification notes"
Cohesion: 0.18
Nodes (11): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures, 7. Still to verify (+3 more)

### Community 8 - "test_events.py"
Cohesion: 0.10
Nodes (24): build_event(), canonical_json(), Envelope, EventType, make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes() (+16 more)

### Community 9 - "replay_engine.py"
Cohesion: 0.15
Nodes (14): fill_missing(), parse_timestamp(), quality_flags(), test_impossible_values_are_flagged(), test_missing_fields_become_null_and_zero_stays_zero(), test_missing_values_are_not_flagged(), test_normal_sample_has_no_flags(), test_offsets_and_z_suffix_convert_to_utc() (+6 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "Skeleton"
Cohesion: 0.11
Nodes (39): Task 5: Frontend data, persona split and linked selection, Task 8: Tyre strategy and Sector heat map, Task 9: Race story, Teammate battles, Highlights, Task C3: Cards cut or locked, SectorDriver, Sectors, SessionResult, HighlightsCard() (+31 more)

### Community 12 - "schemas/analytics.py"
Cohesion: 0.17
Nodes (19): ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency, DriverPace (+11 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.10
Nodes (25): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), pool() (+17 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.13
Nodes (18): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+10 more)

### Community 20 - "package.json"
Cohesion: 0.08
Nodes (36): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+28 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.07
Nodes (18): DatabaseUnavailable, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor, FakeStatus (+10 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "App.tsx"
Cohesion: 0.16
Nodes (20): Task 9: Full-page Assistant, shared conversation components, navigation, Frame(), Sparkle(), AssistantPanel(), CloseIcon(), ExpandIcon(), PANEL, Composer() (+12 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.06
Nodes (39): Global Constraints, How this plan is run, Live Demo Redesign Implementation Plan, Part A — Frame (spec §7.1–§7.3, §7.5), Part C — Live mode frontend (spec §7.4 "State" and "Dashboard"), Part D — Compare redesign (spec §7.6), Review Focus, Session prompts (give the user the next one at the end of each Part) (+31 more)

### Community 25 - "analysis.py"
Cohesion: 0.14
Nodes (19): _brief(), _channel_lap(), _channel_tool(), run(), ChannelArgs, CompareArgs, _faster(), LapArgs (+11 more)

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
Cohesion: 0.17
Nodes (15): client(), get(), test_a_comparison_up_to_a_lap_picks_laps_run_so_far(), test_a_comparison_without_a_cutoff_is_unchanged(), test_a_median_comparison_range_starting_after_the_cutoff_says_so(), test_a_same_lap_comparison_after_the_cutoff_says_the_lap_hasnt_been_run(), test_clean_only_returns_just_the_clean_laps(), test_comparisons_that_cannot_be_made_say_why() (+7 more)

### Community 37 - "test_openf1_client.py"
Cohesion: 0.09
Nodes (19): _detail(), FetchFailed, OpenF1Client, RateLimiter, _seconds(), SourceUnavailable, FakeTime, make_client() (+11 more)

### Community 38 - "test_kafka_producer.py"
Cohesion: 0.08
Nodes (20): Settings, client_config(), connection_config(), DeliveryFailed, KafkaPublisher, _log_error(), _log_throttle(), missing_topics() (+12 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.21
Nodes (21): BatchProcessor, Message, recorded_race_db(), car_events(), event(), load(), messages(), reference_events() (+13 more)

### Community 41 - "api"
Cohesion: 0.29
Nodes (10): build, build, context, target, build, build, command, build (+2 more)

### Community 42 - "environment"
Cohesion: 0.10
Nodes (27): environment, environment, ADMIN_PASSWORD_HASH, AI_FALLBACK_DAILY_REQUEST_CAP, AI_GROUNDING_RETRY, AI_PER_IP_HOURLY_CAP, AI_PRIMARY_DAILY_REQUEST_CAP, CONSUMER_ID (+19 more)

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

### Community 47 - "Badge"
Cohesion: 0.13
Nodes (34): Task 7: Driver Comparison page, Task A6: Page spans and the Driver page picker, Comparison, ComparisonMode, AskAboutThis(), CornersCard(), metres(), speed() (+26 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.10
Nodes (39): call(), error(), test_a_chosen_driver_gets_ranks_and_gaps_to_the_field_best(), test_a_lap_after_the_cut_cant_be_analysed(), test_a_lap_beyond_the_race_is_an_error_result(), test_a_lap_range_uses_its_clean_laps(), test_a_lap_without_a_driver_is_refused(), test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags() (+31 more)

### Community 51 - "errors.py"
Cohesion: 0.20
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "test_laps.py"
Cohesion: 0.11
Nodes (36): classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), derive_race_periods(), close() (+28 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.09
Nodes (17): EvalQuota, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota, OverloadMemory (+9 more)

### Community 54 - "GapChart.tsx"
Cohesion: 0.06
Nodes (70): Task 7: Position chart and Gap chart, Driver, ProgressDriver, ProgressPoint, StintBar, Telemetry, AXIS_LINE, ChartMarker (+62 more)

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.07
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.15
Nodes (36): QuotaExceeded, answer(), calls(), fake_clock(), loop(), Model, test_a_blocked_response_is_a_problem_outcome_and_a_failed_tool_is_counted(), test_a_blocked_response_is_reported_not_shown() (+28 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "preferences.tsx"
Cohesion: 0.08
Nodes (32): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, AiAnswer, App(), AssistantProvider(), pageOf(), asPersona(), asTheme(), deviceTheme() (+24 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "takeaways.py"
Cohesion: 0.14
Nodes (21): _classified(), _closest_teammates(), _count(), display_name(), _engineer(), _fan(), _finish_lap(), _item() (+13 more)

### Community 61 - "vitest"
Cohesion: 0.06
Nodes (37): routes, STEP, fullPage(), json(), lapAnswer, routes(), stubWidth(), routes (+29 more)

### Community 63 - "Worker"
Cohesion: 0.17
Nodes (5): 7.3 Race clock, Command, Worker, effective_speed(), test_requested_speed_is_clamped_to_the_publish_cap()

### Community 64 - "detector.py"
Cohesion: 0.09
Nodes (24): detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row(), _scaled_distance(), _segment() (+16 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.08
Nodes (38): ClassifiedLap, CheckpointState, ConsumerState, Driver, Evidence, FastestLap, Lap, OrderEntry (+30 more)

### Community 68 - "uuid"
Cohesion: 0.11
Nodes (22): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_restarted_run_continues_after_its_checkpoint() (+14 more)

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "ErrorState"
Cohesion: 0.07
Nodes (75): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), Task 4: One retry rule for every ErrorState; KpiCard shows what it has, OrderEntry, PaceRow, Detail(), Fact(), GONE, LapChip() (+67 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.10
Nodes (37): fastest_lap(), is_continuation(), laps_completed_at(), latest_message(), OrderRow, _parse(), race_start(), real_stops() (+29 more)

### Community 72 - "test_ai_streaming.py"
Cohesion: 0.15
Nodes (15): _error_frame(), sse(), start_stream(), frames(), parse(), test_a_failure_after_steps_becomes_an_error_frame(), test_a_frame_is_an_event_line_and_a_json_data_line(), test_a_quiet_wait_sends_keepalive_comments() (+7 more)

### Community 73 - "BehindThisAnswer.tsx"
Cohesion: 0.17
Nodes (19): StepName, BehindThisAnswer(), count(), dataUsedText(), duration(), FILL, Kind, KIND (+11 more)

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.04
Nodes (56): AccessToken, AiQuery, Anomaly, AnomalyContext, ClassifiedLap, CommandQueued, ComparedLap, ComparedLaps (+48 more)

### Community 76 - "lttb_indices"
Cohesion: 0.18
Nodes (8): lttb_indices(), get_telemetry(), _without_placeholders(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "dev.py"
Cohesion: 0.15
Nodes (18): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), cloud_env(), command(), down() (+10 more)

### Community 78 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (18): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_cutoff_leaves_out_anomalies_on_later_laps(), test_a_run_for_an_unknown_session_is_not_found() (+10 more)

### Community 79 - "typing"
Cohesion: 0.16
Nodes (12): BenchmarkArgs, ProfileArgs, _rank(), run_benchmark(), race_sector_summary(), racing_laps(), sector_summary(), lap() (+4 more)

### Community 80 - "numpy"
Cohesion: 0.14
Nodes (18): _clean_floats(), standing_limitations(), lap_report(), _max(), stint_summary(), brake_onsets(), full_throttle_share(), gear_usage() (+10 more)

### Community 81 - "test_distance.py"
Cohesion: 0.12
Nodes (25): align(), AlignedPair, braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace (+17 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.12
Nodes (32): answer(), ask(), calls(), test_a_bad_persona_page_or_lap_is_refused(), test_a_blocked_answer_comes_back_as_a_message(), test_a_cached_answer_does_not_use_an_hourly_question(), test_a_cached_answer_logged_before_traces_still_serves(), test_a_card_question_names_the_card_and_caches_per_card() (+24 more)

### Community 83 - "browser_check.py"
Cohesion: 0.12
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.17
Nodes (13): KnowledgeArgs, KnowledgeTopic, load_topic(), lookup_knowledge(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence() (+5 more)

### Community 85 - "message_handler.py"
Cohesion: 0.14
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 86 - "test_ai_llm_client.py"
Cohesion: 0.13
Nodes (19): classify_error(), http_options(), ModelUnavailable, APITimeoutError, body_429(), FakeHttpError, test_a_429_without_details_is_treated_as_per_minute_with_its_message_delay(), test_a_daily_quota_429_is_terminal_for_the_day() (+11 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.10
Nodes (26): _norm(), main(), any_of(), asserts_fault(), Golden, Score, score(), select() (+18 more)

### Community 88 - "test_anomaly_detector.py"
Cohesion: 0.13
Nodes (21): execute_run(), RunActive, RunOutcome, start_run(), anomalies(), detected(), laps_with(), one() (+13 more)

### Community 89 - "ApiError"
Cohesion: 0.09
Nodes (17): auth_settings(), AuthSettings, not_configured(), require_admin(), get_anomaly(), _item(), list_anomalies(), login() (+9 more)

### Community 90 - "load_context"
Cohesion: 0.12
Nodes (18): unfinished_laps(), _cut_classes(), key_takeaways(), _load(), _official_order(), pace(), _pace(), race_progress() (+10 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "trace.ts"
Cohesion: 0.15
Nodes (21): test_every_card_id_has_a_card_line(), Next: live demo redesign Part C (Live mode frontend), Task 10: "Ask about this" on every card, Task 3: Assistant card plumbing (both stacks), CardId, ProgressEvent, SavedAnswer, TimelineStep (+13 more)

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.11
Nodes (14): verify_password(), create_token(), InvalidToken, verify_token(), test_login_returns_a_bearer_token_for_one_hour(), Clock, test_a_fresh_token_verifies(), test_a_malformed_hash_never_verifies() (+6 more)

### Community 94 - "api-fixtures.ts"
Cohesion: 0.05
Nodes (33): AnswerTrace, Pace, RaceProgress, RaceStory, Takeaways, aiAnswer, anomaly, anomalyItem (+25 more)

### Community 95 - "corners.py"
Cohesion: 0.22
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "ReplayStatusCard.tsx"
Cohesion: 0.16
Nodes (17): AnomalyDetailCard(), titleOf(), AnomalySegmentCard(), Body(), clock(), MODE_WORD, PersistedBar(), ReplayStatusCard() (+9 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "queries.ts"
Cohesion: 0.08
Nodes (69): Task 9: The shell (header, race strip, lap slider, race moment), File structure, Task 10: Admin page, Task 11: Browser check, screenshots and docs, Task 5: Engineer Overview, Task 6: Driver page, Task 9: Replay / Telemetry page, Task A3: Stream strip (+61 more)

### Community 99 - "ReplayControlCard.tsx"
Cohesion: 0.06
Nodes (52): Task 7: Frontend API layer: types, SSE client and assistant state, Task 4: Frontend foundation: API layer, admin token, nav row, shared UI, stacked chart, ApiError, apiPost(), apiStream(), handle(), Params, parseFrame() (+44 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "psycopg_pool"
Cohesion: 0.24
Nodes (6): main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 103 - "session_cache.py"
Cohesion: 0.18
Nodes (10): cached(), clear(), fingerprint(), test_live_pace_reuses_the_assistants_context_instead_of_classifying_again(), test_the_cut_context_is_cached_per_session_and_lap(), test_a_cut_pace_table_is_cached_apart_from_the_whole_race(), test_a_result_is_reused_until_the_row_counts_change_or_the_ttl_passes(), test_kinds_do_not_share_entries_and_an_unknown_session_is_not_kept() (+2 more)

### Community 104 - "backend/app/main.py"
Cohesion: 0.06
Nodes (6): RateLimiter, _age(), health(), create_app(), test_the_context_step_is_announced_to_a_listener_and_a_cache_hit_announces_nothing(), _Stopped

### Community 105 - "CommandQueue"
Cohesion: 0.22
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 106 - "LapClass"
Cohesion: 0.19
Nodes (13): LapClass, consistency(), _driver_row(), _is_clean(), pace_table(), _stint_pace(), _median(), race_events() (+5 more)

### Community 107 - "test_comparison.py"
Cohesion: 0.11
Nodes (18): compare(), lap_conditions(), LapInput, _limitations(), select_laps(), _sub(), _summary(), _when() (+10 more)

### Community 108 - "cut_session"
Cohesion: 0.20
Nodes (14): cut_session(), before_end(), lap_end_time(), _parse(), context(), _lap(), test_a_cut_at_the_last_lap_is_the_same_object(), test_lap_end_time_is_none_without_a_timed_lap() (+6 more)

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
Cohesion: 0.12
Nodes (15): 1. Admin secrets, 2. Supabase, 3. Aiven Kafka, 4. `.env.cloud` (laptop only), 5. Render, 6. Vercel, 7. Connect them, 7a. Gemini relay (Render can't call Gemini directly) (+7 more)

### Community 116 - "record_fixtures.py"
Cohesion: 0.12
Nodes (8): fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable, write_json()

### Community 117 - "base.py"
Cohesion: 0.14
Nodes (16): compact(), declaration(), lap_range(), register(), Tool, LapTimesArgs, run(), _blue_flag() (+8 more)

### Community 118 - "test_api_ai_stream.py"
Cohesion: 0.20
Nodes (11): api(), app_and_model(), Model, frames(), stream(), test_a_bad_body_is_a_plain_422(), test_a_cached_answer_streams_just_the_answer(), test_a_follow_up_and_a_card_reach_the_stream() (+3 more)

### Community 119 - "reads.py"
Cohesion: 0.11
Nodes (24): get_drivers(), get_pace(), get_race_progress(), get_results(), get_sectors(), get_session(), get_state(), get_story() (+16 more)

### Community 120 - "lap_times"
Cohesion: 0.12
Nodes (17): message_kind(), lap_times(), _laps_by_driver(), _acronym(), lap_time_text(), laps_word(), _moment(), race_story() (+9 more)

### Community 121 - "Global constraints"
Cohesion: 0.50
Nodes (3): Global constraints, Phase 8 remaining pages: implementation plan, Review focus

### Community 122 - "typing"
Cohesion: 0.07
Nodes (21): cached_context(), cached_cut_context(), _brief(), Example, generate(), main(), saved_examples(), GeminiClient (+13 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.08
Nodes (22): _answer(), examples(), query(), query_stream(), AiAnswer, AiExamples, AiQuery, ExampleItem (+14 more)

### Community 132 - "test_race_progress.py"
Cohesion: 0.13
Nodes (14): progress_points(), stint_bars(), st(), test_a_pit_lane_pass_merges_into_one_bar(), test_a_used_set_fitted_at_a_real_stop_keeps_its_age(), test_points_stop_when_a_car_retires(), test_progress_follows_only_the_laps_stored(), Global Constraints (+6 more)

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.17
Nodes (9): normalise(), clean_log(), client(), db(), log_row(), test_a_saved_example_brings_its_tools_checks_and_trace(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona() (+1 more)

### Community 134 - "test_api_reads.py"
Cohesion: 0.12
Nodes (10): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_replay_status_brings_producer_consumer_and_progress_together(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404() (+2 more)

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.20
Nodes (6): complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "agent_loop.py"
Cohesion: 0.09
Nodes (18): AgentLoop, intent_of(), LoopResult, _problem_message(), QuotaStore, check(), extract_numbers(), Grounding (+10 more)

### Community 137 - "prompts.py"
Cohesion: 0.12
Nodes (17): _earlier_text(), first_message(), regrounding_message(), system_prompt(), _cache_key(), test_a_live_cutoff_gets_its_own_cache_key(), test_a_long_earlier_answer_is_cut_to_1200_characters(), test_a_question_cannot_spell_out_another_requests_cache_key() (+9 more)

### Community 138 - "controllers/admin.py"
Cohesion: 0.11
Nodes (13): _command_args(), get_producer_command(), queue_producer_command(), run_anomaly_detection(), get_command(), insert_command(), producer_alive(), DetectionStarted (+5 more)

### Community 139 - "test_api_overview.py"
Cohesion: 0.10
Nodes (7): client(), _order_at(), test_a_cutoff_out_of_range_is_refused(), test_pace_matches_the_classified_laps(), test_pace_unknown_session_is_404(), test_pace_up_to_a_lap_uses_only_the_laps_run_so_far(), test_sectors_up_to_a_lap_use_only_the_laps_run_so_far()

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.11
Nodes (19): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 5.1 Personas, 5.2 Themes (+11 more)

### Community 142 - "AnomalyFilters.tsx"
Cohesion: 0.12
Nodes (27): Task 8: Anomalies list and detail, AnomalyFilters(), cancelLap(), change(), resetLap(), setList(), typeLap(), write() (+19 more)

### Community 143 - "synthetic_race.py"
Cohesion: 0.21
Nodes (10): driver(), _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race() (+2 more)

### Community 144 - "test_api_producer.py"
Cohesion: 0.19
Nodes (18): hash_password(), test_admin_access_is_unavailable_when_it_is_not_configured(), admin(), clean_tables(), client(), db(), post(), producer_alive() (+10 more)

### Community 145 - "Review Focus"
Cohesion: 0.22
Nodes (8): test_a_session_without_laps_answers_lap_zero(), Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 11: The assistant panel, Task 12: Browser check, saved examples, docs, Task 4: Persona-aware assistant (prompt, context, cache, log), Task 8: Base components and formats

### Community 146 - "Live demo redesign: new frame, Live mode, Compare (design)"
Cohesion: 0.12
Nodes (15): 10. Calls made by Claude (correct any), 1. Intent, 2. Goals, 3. Non-goals, 4. Anti-goals (failure even if it works), 5. Constraints, 6. Approaches considered, 7.1 Frame (`AppShell`, `Header`, new `Sidebar`) (+7 more)

### Community 149 - "test_ai_context.py"
Cohesion: 0.12
Nodes (27): AiContext, context_block(), cut_ai_context(), _period(), _viewing(), test_the_context_names_the_session_roster_periods_and_limitations(), test_the_context_says_which_page_and_lap_the_user_is_looking_at(), _at() (+19 more)

### Community 151 - "Conversation.tsx"
Cohesion: 0.23
Nodes (13): Conversation(), ConversationProps, Examples(), NoticeIcon(), TurnView(), joinList(), stepLabel(), Check() (+5 more)

### Community 153 - "main.tsx"
Cohesion: 0.15
Nodes (11): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, shouldRetry() (+3 more)

### Community 154 - "raceClock.test.ts"
Cohesion: 0.26
Nodes (8): Anchor, Input, runs(), shown(), useRaceClock(), formatClock(), clock(), Input

### Community 155 - "AnswerView.tsx"
Cohesion: 0.26
Nodes (11): Task 8: "Behind this answer" and live progress, AnswerView(), Chevron(), Fold(), PlainFold(), Block, blocksOf(), inline() (+3 more)

### Community 156 - "verification-notes.md"
Cohesion: 0.13
Nodes (10): How a replay works, Modes, Producer, Settings, Tests, Data source, F1 Telemetry Intelligence Platform, Layout (+2 more)

### Community 157 - "AssistantPanel.test.tsx"
Cohesion: 0.10
Nodes (14): AiExamples, apiError(), dockedPanel(), examplesEngineer, json(), older, routes, stubWidth() (+6 more)

### Community 158 - "circuit_profile"
Cohesion: 0.28
Nodes (7): circuit_profile(), full_throttle_stretches(), speed_class(), test_a_full_throttle_run_needs_300_m(), test_speed_classes_follow_the_bands(), test_straights_say_which_corner_they_follow_and_zones_without_a_minimum_are_skipped(), test_zones_without_turn_labels_keep_their_zone_names()

### Community 159 - "gemini.ts"
Cohesion: 0.31
Nodes (7): env(), failure(), FORWARDED_HEADERS, GET(), POST(), relay(), sameSecret()

### Community 161 - "11. AI Race Engineer assistant"
Cohesion: 0.20
Nodes (10): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check, 11.8 Quota and abuse controls (+2 more)

### Community 162 - "6. Kafka"
Cohesion: 0.22
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 163 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 164 - "Sidebar.tsx"
Cohesion: 0.15
Nodes (22): Task A2: AppShell three columns, top bar, status chip, bento `Cell`, Header(), ICON, Moon(), PERSONAS, Sun(), IconName, NavIcon() (+14 more)

### Community 165 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, framework, functions, api/gemini.ts, regions, rewrites, $schema

### Community 166 - "StatusChip.test.tsx"
Cohesion: 0.16
Nodes (8): ReplayStatus, RunStatus, chipText(), PLAYING, noRun, idle, routes, running

### Community 167 - "Review Focus"
Cohesion: 0.14
Nodes (8): Quota, Global Constraints, Phase 8 · AI Assistant Slice Implementation Plan, Review Focus, Task 11: Browser check and docs, Task 1: Loop timeline and live step events, Task 3: Follow-up questions and card context, Task 4: Streaming endpoint `POST /api/ai/query/stream`

### Community 168 - "AssistantPage.tsx"
Cohesion: 0.29
Nodes (7): Persona, Framing(), other(), PERSONA_LABELS, TOOL_CATALOGUE, TOOL_LABELS, Preferences

### Community 169 - "AdminPage.test.tsx"
Cohesion: 0.27
Nodes (5): answer(), apiError(), baseRoutes, json(), queued()

### Community 170 - "Handoff: Phase 8 after the AI assistant slice"
Cohesion: 0.25
Nodes (7): Deploying feedback round 1, Done, Handoff: live demo redesign, Parts A (frame) and B (Live mode backend) done, Hard rules (owner), How to run things, Production (live since 2026-12-01), useAssistantDraft()

### Community 171 - "json"
Cohesion: 0.22
Nodes (5): test_the_whole_field_fits_in_one_benchmark_call(), pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 172 - "RunningOrderCard.test.tsx"
Cohesion: 0.22
Nodes (8): move(), Props, slider(), bodyRows(), pitted, renderCard(), rowOf(), table()

### Community 173 - "resolve_driver"
Cohesion: 0.24
Nodes (6): DriverRefError, resolve_driver(), RosterEntry, test_an_ambiguous_reference_asks_rather_than_guesses(), test_numbers_acronyms_and_names_resolve(), test_unknown_references_say_so()

### Community 174 - "Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan"
Cohesion: 0.18
Nodes (10): After all tasks (controller), Batch B — Error and loading states a visitor can hit, Batch C — Cleanup (do last; drop if time runs short), Global Constraints, Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan, Review Focus, Task 5: Compare and Replay control stop waiting forever on a failed request, Task 6: Anomaly filters: a stale driver stays visible; the lap filter waits for typing to stop (+2 more)

### Community 175 - "assistant.tsx"
Cohesion: 0.12
Nodes (14): Batch A — Assistant (do first), Task 2: Trace arguments: nested values and empty values, Task 3: One draft for the docked panel and the full-page assistant, ExampleItem, Assistant, AssistantContext, AssistantDraft, AssistantDraftContext (+6 more)

### Community 176 - "tools/events.py"
Cohesion: 0.31
Nodes (4): _after(), AnomalyArgs, RaceEventArgs, run_race_event()

### Community 178 - "Frontend Design"
Cohesion: 0.29
Nodes (6): Design principles, Frontend Design, Ground your designs in the subject matter, More on writing in design, Process: plan, review against the brief, build, critique, Restraint and self-critique

### Community 179 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.18
Nodes (11): 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit, 3.7 Race control, 3.7a Gear and brake under braking (found in Phase 6) (+3 more)

### Community 180 - "urlState.test.tsx"
Cohesion: 0.22
Nodes (4): UrlState, DriverToggle(), Harness(), renderAt()

### Community 181 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 182 - "build_context"
Cohesion: 0.25
Nodes (6): build_context(), _display_name(), cut_env(), env(), test_anomalies_come_from_the_stored_results(), test_anomalies_stop_at_the_cut()

### Community 183 - "parse_turn"
Cohesion: 0.43
Nodes (4): ModelTurn, parse_turn(), test_function_calls_are_listed_and_the_steps_kept_unchanged(), test_the_answer_text_is_joined_from_model_output()

### Community 184 - "lap_numbers"
Cohesion: 0.29
Nodes (5): lap_numbers(), test_bad_calls_become_error_results_not_exceptions(), test_channel_tools_report_their_channel_for_both_drivers(), test_no_tool_returns_a_lap_after_the_cut(), test_the_lap_scan_finds_laps_after_the_cut_in_a_full_result()

### Community 185 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, typecheck

### Community 186 - "ToolOutcome"
Cohesion: 0.53
Nodes (6): execute(), done(), ToolOutcome, test_parallel_calls_run_concurrently_and_return_in_call_order(), run(), run()

### Community 187 - "Frontend"
Cohesion: 0.33
Nodes (6): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters

### Community 188 - "AnomaliesPage.test.tsx"
Cohesion: 0.33
Nodes (3): LAP_FILTER_DELAY_MS, baseRoutes, routes

### Community 190 - "Part B — Live mode backend (spec §7.4 "Assistant (backend)" and the `up_to_lap` endpoints)"
Cohesion: 0.50
Nodes (4): Part B — Live mode backend (spec §7.4 "Assistant (backend)" and the `up_to_lap` endpoints), Task B1: `cut_session` helper, Task B4: Query parameter, prompt, cache key, Task B5: Part B close-out

## Knowledge Gaps
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Global Constraints` connect `Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan` to `detector.py`, `main.tsx`, `ErrorState`, `reads.py`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `useDashboard()` (e.g. with `Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status)` and `Task 9: The shell (header, race strip, lap slider, race moment)`) actually correct?**
  _`useDashboard()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `ErrorState()` connect `ErrorState` to `ReplayStatusCard.tsx`, `queries.ts`, `Skeleton`, `AnomalyFilters.tsx`, `Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan`, `Badge`, `GapChart.tsx`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Why does `Review Focus` connect `Review Focus` to `queries.ts`, `preferences.tsx`, `ErrorState`, `test_race_state.py`, `base.py`, `test_ai_golden.py`, `reads.py`, `typing`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._