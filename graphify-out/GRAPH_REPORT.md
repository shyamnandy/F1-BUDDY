# Graph Report - F1-BUDDY  (2026-12-02)

## Corpus Check
- 397 files · ~408,192 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 3885 nodes · 10698 edges · 187 communities (158 shown, 29 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 587 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e1ceb8d7`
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
- producer/app/main.py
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
- useDashboard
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
- format.ts
- test_ai_golden.py
- test_anomaly_detector.py
- auth/admin.py
- load_context
- postgres
- base.py
- test_api_anomalies.py
- api-fixtures.ts
- corners.py
- main.tsx
- Page Layout Patterns
- useDrivers
- ReplayControlCard.tsx
- Loading States
- psycopg_pool
- session_cache.py
- client_ip
- CommandQueue
- check
- context_block
- AnomalyDetailCard.tsx
- Component Patterns
- test_consumer_kafka.py
- Design System Specifications
- test_health.py
- SF Symbols Integration
- Form Design Patterns
- Deployment
- record_fixtures.py
- test_api_state.py
- backend/README.md
- reads.py
- lap_times
- not_found
- service.py
- controllers/ai.py
- test_race_progress.py
- test_api_ai_examples.py
- test_api_reads.py
- repositories/anomalies.py
- agent_loop.py
- prompts.py
- controllers/admin.py
- test_api_overview.py
- EvalQuota
- Phase 8 design: the dashboard, two personas and the race engineer panel
- AnomalyFilters.tsx
- test_api_ai_stream.py
- test_api_producer.py
- Review Focus
- trace.ts
- RaceMoment
- typing
- comparison.py
- Framing.tsx
- Task 7: Frontend API layer: types, SSE client and assistant state
- Conversation.tsx
- AnswerView.tsx
- Backend
- AssistantPanel.test.tsx
- circuit_profile
- gemini.ts
- repositories/__init__.py
- 11. AI Race Engineer assistant
- 6. Kafka
- 9. Analytics engine (deterministic Python, numpy)
- Shell.test.tsx
- vercel.json
- circuit.py
- Review Focus
- assistantState.test.tsx
- AdminPage.test.tsx
- Handoff: Phase 8 after the AI assistant slice
- logging_config.py
- RunningOrderCard.test.tsx
- adminState.test.tsx
- Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan
- urlState.test.tsx
- tools/events.py
- 5. Decisions taken with the owner
- Review Focus
- Frontend
- Producer
- 7. Producer
- LapSlider.test.tsx
- F1 Telemetry Intelligence Platform
- 4. Architecture
- 8. Database
- cloud_env

## God Nodes (most connected - your core abstractions)
1. `useDashboard()` - 86 edges
2. `Card()` - 74 edges
3. `AskAboutThis()` - 65 edges
4. `Skeleton()` - 64 edges
5. `ErrorState()` - 61 edges
6. `Badge()` - 61 edges
7. `retryFor()` - 60 edges
8. `react` - 52 edges
9. `EmptyState()` - 50 edges
10. `vitest` - 48 edges

## Surprising Connections (you probably didn't know these)
- `Task 3: Follow-up questions and card context` --references--> `first_message()`  [INFERRED]
  docs/superpowers/plans/2026-12-02-phase8-ai-assistant-slice.md → backend/app/ai/prompts.py
- `Next: the owner's feedback (Thursday)` --references--> `formatArguments()`  [INFERRED]
  docs/superpowers/handoff.md → frontend/src/components/assistant/trace.ts
- `Task 2: Trace arguments: nested values and empty values` --references--> `formatArguments()`  [INFERRED]
  docs/superpowers/plans/2026-12-03-phase8-feedback-round-1.md → frontend/src/components/assistant/trace.ts
- `Task 6: Takeaways card and Result card` --references--> `ResultCard()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-phase8-slice2a-fan-overview.md → frontend/src/components/overview/ResultCard.tsx
- `Task 5: Compare and Replay control stop waiting forever on a failed request` --references--> `ErrorState()`  [INFERRED]
  docs/superpowers/plans/2026-12-03-phase8-feedback-round-1.md → frontend/src/components/ui/ErrorState.tsx

## Import Cycles
- None detected.

## Communities (187 total, 29 thin omitted)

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

### Community 7 - "Verification notes"
Cohesion: 0.08
Nodes (24): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 13. Race state (Phase 8 slice 1, 2026-12-01), 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 3.1 Fields per endpoint, 3.2 `car_data` sampling (+16 more)

### Community 8 - "test_events.py"
Cohesion: 0.08
Nodes (28): pick_records(), write_samples(), build_event(), canonical_json(), Envelope, EventType, make_event_id(), test_committed_samples_match_what_the_producer_builds() (+20 more)

### Community 9 - "producer/app/main.py"
Cohesion: 0.09
Nodes (8): Command, Settings, JsonFormatter, main(), StartArgs, effective_speed(), _Stopped, test_requested_speed_is_clamped_to_the_publish_cap()

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "Skeleton"
Cohesion: 0.08
Nodes (49): Task 6: Driver page, Driver, LapAnalysis, PaceRow, LapChip(), DriverLapsCard(), seconds(), DriverStintsCard() (+41 more)

### Community 12 - "schemas/analytics.py"
Cohesion: 0.15
Nodes (21): ClassifiedLap, ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency (+13 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.10
Nodes (25): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), synthetic_race_db() (+17 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.13
Nodes (18): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+10 more)

### Community 20 - "package.json"
Cohesion: 0.06
Nodes (43): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+35 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.06
Nodes (19): DatabaseUnavailable, DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeKafkaMessage, FakeProcessor (+11 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "AssistantPanel.tsx"
Cohesion: 0.12
Nodes (27): Task 9: Full-page Assistant, shared conversation components, navigation, HistoryTurn, Page, AssistantPanel(), CloseIcon(), ExpandIcon(), PANEL, Composer() (+19 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.13
Nodes (19): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+11 more)

### Community 25 - "analysis.py"
Cohesion: 0.17
Nodes (15): _brief(), _channel_lap(), _channel_tool(), run(), ChannelArgs, CompareArgs, _faster(), LapArgs (+7 more)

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
Cohesion: 0.20
Nodes (22): BatchProcessor, Message, pool(), recorded_race_db(), car_events(), event(), load(), messages() (+14 more)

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
Cohesion: 0.15
Nodes (28): Comparison, ComparisonMode, Examples(), CornersCard(), metres(), speed(), DeltaCard(), Controls() (+20 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.10
Nodes (33): call(), env(), error(), test_a_chosen_driver_gets_ranks_and_gaps_to_the_field_best(), test_a_lap_beyond_the_race_is_an_error_result(), test_a_lap_range_uses_its_clean_laps(), test_a_lap_without_a_driver_is_refused(), test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags() (+25 more)

### Community 51 - "errors.py"
Cohesion: 0.12
Nodes (8): _age(), health(), envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "test_laps.py"
Cohesion: 0.08
Nodes (45): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), derive_race_periods() (+37 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.11
Nodes (17): Caps, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota, OverloadMemory (+9 more)

### Community 54 - "GapChart.tsx"
Cohesion: 0.07
Nodes (59): Task 7: Position chart and Gap chart, ProgressDriver, ProgressPoint, StintBar, Telemetry, AXIS_LINE, ChartMarker, ChartPanel (+51 more)

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.07
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.06
Nodes (64): classify_error(), http_options(), ModelTurn, ModelUnavailable, parse_turn(), QuotaExceeded, ToolOutcome, APITimeoutError (+56 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "preferences.tsx"
Cohesion: 0.11
Nodes (25): asPersona(), asTheme(), deviceTheme(), PreferencesContext, PreferencesProvider(), readStored(), subscribeDevice(), Theme (+17 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "takeaways.py"
Cohesion: 0.13
Nodes (22): lap_time_text(), _classified(), _closest_teammates(), _count(), display_name(), _engineer(), _fan(), _finish_lap() (+14 more)

### Community 61 - "vitest"
Cohesion: 0.08
Nodes (32): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, LAP_FILTER_DELAY_MS, baseRoutes, routes, routes, routes, driverLaps, routes (+24 more)

### Community 64 - "detector.py"
Cohesion: 0.10
Nodes (22): detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _row(), _scaled_distance(), _segment() (+14 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.08
Nodes (36): CheckpointState, ConsumerState, Driver, Evidence, FastestLap, OrderEntry, Pace, PaceRow (+28 more)

### Community 68 - "uuid"
Cohesion: 0.11
Nodes (21): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_restarted_run_continues_after_its_checkpoint() (+13 more)

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "useDashboard"
Cohesion: 0.12
Nodes (58): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), Task 5: Frontend data, persona split and linked selection, Task 8: Tyre strategy and Sector heat map, Task 9: Race story, Teammate battles, Highlights, Task 4: One retry rule for every ErrorState; KpiCard shows what it has, AnomalyListCard(), Rows(), AnomalySegmentCard() (+50 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.10
Nodes (38): fastest_lap(), lap_times(), _laps_by_driver(), laps_completed_at(), latest_message(), OrderRow, _parse(), race_start() (+30 more)

### Community 72 - "test_ai_streaming.py"
Cohesion: 0.13
Nodes (18): _error_frame(), sse(), start_stream(), frames(), ApiError, parse(), test_a_failure_after_steps_becomes_an_error_frame(), run() (+10 more)

### Community 73 - "BehindThisAnswer.tsx"
Cohesion: 0.15
Nodes (21): StepName, BehindThisAnswer(), count(), dataUsedText(), duration(), FILL, Kind, KIND (+13 more)

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.04
Nodes (60): AccessToken, AiQuery, AnomalyContext, AnomalyList, ClassifiedLap, CommandQueued, ComparedLap, ComparedLaps (+52 more)

### Community 76 - "lttb_indices"
Cohesion: 0.33
Nodes (6): lttb_indices(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole(), test_three_points_keep_the_ends_and_the_spike_between_them()

### Community 77 - "dev.py"
Cohesion: 0.19
Nodes (16): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), command(), down(), env_file_value() (+8 more)

### Community 78 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (17): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict() (+9 more)

### Community 79 - "typing"
Cohesion: 0.22
Nodes (8): race_sector_summary(), racing_laps(), sector_summary(), lap(), test_racing_laps_leave_out_lap_one_pit_laps_and_neutralised_laps(), test_sector_summary_gives_best_median_top_speed_and_field_best(), test_top_speed_uses_every_lap_not_just_racing_laps(), Task 5: Tools `get_circuit_profile` and `get_sector_benchmark`

### Community 80 - "numpy"
Cohesion: 0.10
Nodes (28): _clean_floats(), lap_report(), _max(), stint_summary(), LapClass, brake_onsets(), consistency(), full_throttle_share() (+20 more)

### Community 81 - "test_distance.py"
Cohesion: 0.13
Nodes (26): align(), AlignedPair, braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), LapTrace (+18 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.14
Nodes (25): answer(), ask(), calls(), test_a_bad_persona_page_or_lap_is_refused(), test_a_blocked_answer_comes_back_as_a_message(), test_a_cached_answer_does_not_use_an_hourly_question(), test_a_cached_answer_logged_before_traces_still_serves(), test_a_card_question_names_the_card_and_caches_per_card() (+17 more)

### Community 83 - "browser_check.py"
Cohesion: 0.12
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.20
Nodes (10): KnowledgeArgs, KnowledgeTopic, load_topic(), lookup_knowledge(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence() (+2 more)

### Community 85 - "message_handler.py"
Cohesion: 0.14
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 86 - "format.ts"
Cohesion: 0.12
Nodes (22): OrderEntry, TrackStatus, RunStatusLine(), Moment(), occasion(), place(), RaceStrip(), STATUS (+14 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.13
Nodes (23): main(), asserts_fault(), Golden, Score, score(), select(), summary(), declarations() (+15 more)

### Community 88 - "test_anomaly_detector.py"
Cohesion: 0.13
Nodes (21): execute_run(), RunActive, RunOutcome, start_run(), anomalies(), detected(), laps_with(), one() (+13 more)

### Community 89 - "auth/admin.py"
Cohesion: 0.11
Nodes (14): auth_settings(), AuthSettings, not_configured(), require_admin(), get_anomaly(), _item(), list_anomalies(), login() (+6 more)

### Community 90 - "load_context"
Cohesion: 0.15
Nodes (13): unfinished_laps(), key_takeaways(), _official_order(), pace(), _pace(), race_progress(), race_state(), acronym() (+5 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "base.py"
Cohesion: 0.16
Nodes (17): declaration(), execute(), done(), lap_range(), register(), Tool, ToolEnv, LapTimesArgs (+9 more)

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.09
Nodes (18): hash_password(), main(), verify_password(), create_token(), InvalidToken, verify_token(), test_admin_access_is_unavailable_when_it_is_not_configured(), test_login_returns_a_bearer_token_for_one_hour() (+10 more)

### Community 94 - "api-fixtures.ts"
Cohesion: 0.05
Nodes (34): AnswerTrace, Pace, RaceProgress, RaceStory, Sectors, Takeaways, aiAnswer, anomaly (+26 more)

### Community 95 - "corners.py"
Cohesion: 0.22
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "main.tsx"
Cohesion: 0.15
Nodes (11): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, shouldRetry() (+3 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "useDrivers"
Cohesion: 0.09
Nodes (34): File structure, Task 11: Browser check, screenshots and docs, Task 4: Frontend foundation: API layer, admin token, nav row, shared UI, stacked chart, Task 7: Driver Comparison page, Task 9: Replay / Telemetry page, Params, Sparkle(), Header() (+26 more)

### Community 99 - "ReplayControlCard.tsx"
Cohesion: 0.06
Nodes (67): Task 10: Admin page, Task 5: Engineer Overview, ApiError, apiGet(), apiPost(), apiStream(), handle(), parseFrame() (+59 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "psycopg_pool"
Cohesion: 0.24
Nodes (6): main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 103 - "session_cache.py"
Cohesion: 0.22
Nodes (6): cached(), clear(), fingerprint(), test_a_result_is_reused_until_the_row_counts_change_or_the_ttl_passes(), test_kinds_do_not_share_entries_and_an_unknown_session_is_not_kept(), test_pace_is_computed_once_per_unchanged_session()

### Community 104 - "client_ip"
Cohesion: 0.24
Nodes (7): client_ip(), make_request(), test_a_configured_header_that_is_missing_falls_back_to_the_socket_address(), test_a_list_valued_header_uses_its_first_address(), test_no_socket_address_and_no_header_gives_unknown(), test_the_configured_header_wins_over_the_socket_address(), test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers()

### Community 105 - "CommandQueue"
Cohesion: 0.23
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 106 - "check"
Cohesion: 0.18
Nodes (13): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_each_persona_features_one_question_per_segment_for_any_session(), test_an_answer_built_from_tool_numbers_is_verified() (+5 more)

### Community 107 - "context_block"
Cohesion: 0.13
Nodes (17): context_block(), DriverRefError, _norm(), resolve_driver(), RosterEntry, any_of(), test_the_context_names_the_session_roster_periods_and_limitations(), test_the_context_says_which_page_and_lap_the_user_is_looking_at() (+9 more)

### Community 108 - "AnomalyDetailCard.tsx"
Cohesion: 0.13
Nodes (23): Task 9: The shell (header, race strip, lap slider, race moment), Task 8: Anomalies list and detail, Anomaly, Frame(), AnomalyDetailCard(), Detail(), Fact(), GONE (+15 more)

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.08
Nodes (15): ConsumerSettings, consumer_config(), ConsumerWorker, main(), DeadLetterPublisher, ConsumerStatusStore, committed(), count() (+7 more)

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

### Community 117 - "test_api_state.py"
Cohesion: 0.12
Nodes (3): client(), test_a_session_without_laps_answers_lap_zero(), test_bad_moments_are_refused()

### Community 119 - "reads.py"
Cohesion: 0.23
Nodes (14): get_drivers(), drivers(), lap_window(), list_sessions(), race_control_messages(), replay_status(), _rows(), session_detail() (+6 more)

### Community 120 - "lap_times"
Cohesion: 0.13
Nodes (15): cars_in(), message_kind(), _acronym(), laps_word(), _moment(), race_story(), acr(), test_cars_named_in_a_message() (+7 more)

### Community 121 - "not_found"
Cohesion: 0.09
Nodes (18): get_laps(), get_pace(), get_race_progress(), get_results(), get_sectors(), get_session(), get_state(), get_story() (+10 more)

### Community 122 - "service.py"
Cohesion: 0.06
Nodes (19): _brief(), Example, generate(), main(), saved_examples(), GeminiClient, AiSettings, answer_question() (+11 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.12
Nodes (15): _answer(), examples(), query(), query_stream(), AiAnswer, AiExamples, AiQuery, ExampleItem (+7 more)

### Community 132 - "test_race_progress.py"
Cohesion: 0.19
Nodes (9): progress_points(), stint_bars(), is_continuation(), stints_by_driver(), st(), test_a_pit_lane_pass_merges_into_one_bar(), test_a_used_set_fitted_at_a_real_stop_keeps_its_age(), test_points_stop_when_a_car_retires() (+1 more)

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.19
Nodes (9): normalise(), clean_log(), client(), db(), log_row(), test_a_saved_example_brings_its_tools_checks_and_trace(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona() (+1 more)

### Community 134 - "test_api_reads.py"
Cohesion: 0.12
Nodes (9): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404(), test_unknown_paths_use_the_error_envelope() (+1 more)

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.20
Nodes (6): complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "agent_loop.py"
Cohesion: 0.13
Nodes (7): AgentLoop, intent_of(), LoopResult, _problem_message(), QuotaStore, ModelClient, regrounding_message()

### Community 137 - "prompts.py"
Cohesion: 0.21
Nodes (12): _earlier_text(), first_message(), system_prompt(), test_a_long_earlier_answer_is_cut_to_1200_characters(), test_an_unknown_persona_is_refused(), test_each_persona_gets_the_shared_rules_and_its_own_style(), test_nested_or_loose_tags_cannot_reassemble_into_a_closing_tag(), test_tags_inside_earlier_turns_cannot_close_the_block() (+4 more)

### Community 138 - "controllers/admin.py"
Cohesion: 0.11
Nodes (13): _command_args(), get_producer_command(), queue_producer_command(), run_anomaly_detection(), get_command(), insert_command(), producer_alive(), DetectionStarted (+5 more)

### Community 139 - "test_api_overview.py"
Cohesion: 0.13
Nodes (3): client(), test_pace_matches_the_classified_laps(), test_pace_unknown_session_is_404()

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.18
Nodes (11): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 6. Backend additions (only what the slices need), 7. Assistant scope per persona (+3 more)

### Community 142 - "AnomalyFilters.tsx"
Cohesion: 0.13
Nodes (23): AnomalyFilters(), cancelLap(), change(), resetLap(), setList(), typeLap(), write(), SEVERITY_LABEL (+15 more)

### Community 143 - "test_api_ai_stream.py"
Cohesion: 0.20
Nodes (11): api(), app_and_model(), Model, frames(), stream(), test_a_bad_body_is_a_plain_422(), test_a_cached_answer_streams_just_the_answer(), test_a_follow_up_and_a_card_reach_the_stream() (+3 more)

### Community 144 - "test_api_producer.py"
Cohesion: 0.11
Nodes (26): driver(), _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race() (+18 more)

### Community 145 - "Review Focus"
Cohesion: 0.22
Nodes (8): Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 11: The assistant panel, Task 12: Browser check, saved examples, docs, Task 4: Persona-aware assistant (prompt, context, cache, log), Task 8: Base components and formats, useAiExamples()

### Community 146 - "trace.ts"
Cohesion: 0.18
Nodes (17): test_every_card_id_has_a_card_line(), Task 3: Assistant card plumbing (both stacks), CardId, ProgressEvent, SavedAnswer, TimelineStep, AskAboutThisProps, toolLabel() (+9 more)

### Community 149 - "typing"
Cohesion: 0.08
Nodes (10): AiContext, build_context(), cached_context(), _display_name(), _viewing(), _median(), race_events(), _when() (+2 more)

### Community 151 - "comparison.py"
Cohesion: 0.30
Nodes (8): compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary(), _when()

### Community 152 - "Framing.tsx"
Cohesion: 0.26
Nodes (8): Persona, Framing(), other(), useContextLine(), PERSONA_LABELS, TOOL_CATALOGUE, TOOL_LABELS, Preferences

### Community 153 - "Task 7: Frontend API layer: types, SSE client and assistant state"
Cohesion: 0.18
Nodes (6): Task 7: Frontend API layer: types, SSE client and assistant state, Batch A — Assistant (do first), Task 2: Trace arguments: nested values and empty values, Task 3: One draft for the docked panel and the full-page assistant, ExampleItem, Assistant

### Community 154 - "Conversation.tsx"
Cohesion: 0.30
Nodes (10): ConversationProps, NoticeIcon(), TurnView(), joinList(), stepLabel(), Check(), currentStep(), Dot() (+2 more)

### Community 155 - "AnswerView.tsx"
Cohesion: 0.26
Nodes (11): Task 8: "Behind this answer" and live progress, AnswerView(), Chevron(), Fold(), PlainFold(), Block, blocksOf(), inline() (+3 more)

### Community 156 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 157 - "AssistantPanel.test.tsx"
Cohesion: 0.18
Nodes (9): AiExamples, apiError(), dockedPanel(), examplesEngineer, json(), older, routes, stubWidth() (+1 more)

### Community 158 - "circuit_profile"
Cohesion: 0.28
Nodes (7): circuit_profile(), full_throttle_stretches(), speed_class(), test_a_full_throttle_run_needs_300_m(), test_speed_classes_follow_the_bands(), test_straights_say_which_corner_they_follow_and_zones_without_a_minimum_are_skipped(), test_zones_without_turn_labels_keep_their_zone_names()

### Community 159 - "gemini.ts"
Cohesion: 0.31
Nodes (7): env(), failure(), FORWARDED_HEADERS, GET(), POST(), relay(), sameSecret()

### Community 161 - "11. AI Race Engineer assistant"
Cohesion: 0.18
Nodes (11): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check (+3 more)

### Community 162 - "6. Kafka"
Cohesion: 0.22
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

### Community 163 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 164 - "Shell.test.tsx"
Cohesion: 0.25
Nodes (5): NAV, NavItem, older, routes, twoSessions

### Community 165 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, framework, functions, api/gemini.ts, regions, rewrites, $schema

### Community 166 - "circuit.py"
Cohesion: 0.39
Nodes (5): BenchmarkArgs, ProfileArgs, _rank(), run_benchmark(), run_profile()

### Community 167 - "Review Focus"
Cohesion: 0.20
Nodes (9): Global Constraints, Phase 8 · AI Assistant Slice Implementation Plan, Review Focus, Task 10: "Ask about this" on every card, Task 11: Browser check and docs, Task 1: Loop timeline and live step events, Task 2: The service records and returns the trace (live, cached and saved answers), Task 3: Follow-up questions and card context (+1 more)

### Community 168 - "assistantState.test.tsx"
Cohesion: 0.10
Nodes (18): AiAnswer, App(), useAskAssistant(), AssistantProvider(), pageOf(), STEP, fullPage(), json() (+10 more)

### Community 169 - "AdminPage.test.tsx"
Cohesion: 0.27
Nodes (5): answer(), apiError(), baseRoutes, json(), queued()

### Community 170 - "Handoff: Phase 8 after the AI assistant slice"
Cohesion: 0.25
Nodes (7): Deploying feedback round 1, Done, Handoff: Phase 8 after feedback round 1, Hard rules (owner), How to run things, Next: the owner's feedback (Thursday), Production (live since 2026-12-01)

### Community 172 - "RunningOrderCard.test.tsx"
Cohesion: 0.47
Nodes (5): bodyRows(), pitted, renderCard(), rowOf(), table()

### Community 173 - "adminState.test.tsx"
Cohesion: 0.33
Nodes (3): Admin, login, Probe()

### Community 174 - "Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan"
Cohesion: 0.20
Nodes (9): After all tasks (controller), Batch B — Error and loading states a visitor can hit, Batch C — Cleanup (do last; drop if time runs short), Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan, Review Focus, Task 5: Compare and Replay control stop waiting forever on a failed request, Task 6: Anomaly filters: a stale driver stays visible; the lap filter waits for typing to stop, Task 7: Pace rank tie-break and dead code (+1 more)

### Community 175 - "urlState.test.tsx"
Cohesion: 0.24
Nodes (3): UrlState, Harness(), renderAt()

### Community 176 - "tools/events.py"
Cohesion: 0.33
Nodes (5): _after(), AnomalyArgs, RaceEventArgs, run_anomalies(), run_race_event()

### Community 177 - "5. Decisions taken with the owner"
Cohesion: 0.25
Nodes (8): 5.1 Personas, 5.2 Themes, 5.3 The race at a moment, 5.4 Header, 5.5 Results and running order, 5.6 Pages, 5.7 Insight features (all four groups agreed), 5. Decisions taken with the owner

### Community 178 - "Review Focus"
Cohesion: 0.29
Nodes (6): Global Constraints, Phase 8 · Slice 2A (Overview data + Fan Overview) Implementation Plan, Review Focus, Task 10: Fan Overview layout, browser check, docs, Task 2: Sector summary (best and median sectors, top speed), Task 6: Takeaways card and Result card

### Community 179 - "Frontend"
Cohesion: 0.33
Nodes (6): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters

### Community 180 - "Producer"
Cohesion: 0.33
Nodes (5): How a replay works, Modes, Producer, Settings, Tests

### Community 181 - "7. Producer"
Cohesion: 0.40
Nodes (5): 7.1 Replay workflow, 7.2 Run statuses, 7.3 Control through the database, 7.4 Three positions, never conflated, 7. Producer

### Community 182 - "LapSlider.test.tsx"
Cohesion: 0.50
Nodes (3): move(), Props, slider()

### Community 183 - "F1 Telemetry Intelligence Platform"
Cohesion: 0.40
Nodes (5): Data source, F1 Telemetry Intelligence Platform, Layout, Local development, The AI assistant

### Community 184 - "4. Architecture"
Cohesion: 0.50
Nodes (4): 4.1 Data flow, 4.2 Responsibilities, 4.3 Runtime modes, 4. Architecture

### Community 185 - "8. Database"
Cohesion: 0.50
Nodes (4): 8.1 Access and migrations, 8.3 Storage budget, 8.4 Query rules, 8. Database

## Knowledge Gaps
- **29 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Task 3: Assistant card plumbing (both stacks)` connect `trace.ts` to `detector.py`, `useDrivers`, `useDashboard`, `test_race_state.py`, `context_block`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `useDashboard()` (e.g. with `Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status)` and `Task 9: The shell (header, race strip, lap slider, race moment)`) actually correct?**
  _`useDashboard()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ReplayControlCard.tsx` to `components.jsx`, `Skeleton`, `AnomalyFilters.tsx`, `package.json`, `AssistantPanel.tsx`, `LapSlider.tsx`, `Conversation.tsx`, `AnswerView.tsx`, `Badge`, `GapChart.tsx`, `LapSlider.test.tsx`, `preferences.tsx`, `vitest`, `useDashboard`, `BehindThisAnswer.tsx`, `types.ts`, `main.tsx`, `useDrivers`, `AnomalyDetailCard.tsx`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `Review Focus` connect `Review Focus` to `useDashboard`, `test_race_state.py`, `AnomalyDetailCard.tsx`, `test_api_state.py`, `test_ai_golden.py`, `reads.py`, `service.py`, `base.py`, `vitest`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._