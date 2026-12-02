# Graph Report - F1-BUDDY  (2026-12-02)

## Corpus Check
- 396 files · ~403,113 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 3850 nodes · 10599 edges · 174 communities (146 shown, 28 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 578 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9d2058d1`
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
- Card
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
- telemetry.py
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
- assistantState.test.tsx
- Page Layout Patterns
- SpeedChart.tsx
- ReplayControlCard.tsx
- Loading States
- psycopg_pool
- session_cache.py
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
- Verification notes
- lap_times
- not_found
- service.py
- controllers/ai.py
- test_race_progress.py
- test_api_ai_examples.py
- test_api_reads.py
- repositories/anomalies.py
- agent_loop.py
- race.py
- controllers/admin.py
- test_api_overview.py
- EvalQuota
- Phase 8 design: the dashboard, two personas and the race engineer panel
- Header.tsx
- ReplayStatusCard.tsx
- test_api_producer.py
- Review Focus
- trace.ts
- RaceMoment
- LapClass
- StackedChart.tsx
- assistant/labels.ts
- assistant.tsx
- TeammateBattlesCard.tsx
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
- repositories/producer.py
- AssistantPage.test.tsx
- AdminPage.test.tsx
- Handoff: Phase 8 after the AI assistant slice
- logging_config.py
- RunningOrderCard.test.tsx
- Admin

## God Nodes (most connected - your core abstractions)
1. `useDashboard()` - 86 edges
2. `Card()` - 76 edges
3. `AskAboutThis()` - 65 edges
4. `Skeleton()` - 64 edges
5. `Badge()` - 61 edges
6. `ErrorState()` - 58 edges
7. `react` - 51 edges
8. `EmptyState()` - 50 edges
9. `vitest` - 48 edges
10. `RacePeriod` - 42 edges

## Surprising Connections (you probably didn't know these)
- `Deploying the AI slice (in this order; see `docs/deployment.md` → this slice)` --references--> `cached_context()`  [INFERRED]
  docs/superpowers/handoff.md → backend/app/ai/context.py
- `11.4 Tools` --references--> `lookup_knowledge()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/ai/knowledge/__init__.py
- `11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30)` --references--> `choose_model()`  [INFERRED]
  docs/verification-notes.md → backend/app/ai/quota.py
- `11.3 Context` --references--> `driver_comparison()`  [INFERRED]
  F1_Telemetry_Intelligence_Master_Prompt_v2.md → backend/app/controllers/analytics.py
- `12. Running order and the official result (Phase 8, 2026-11-30)` --references--> `session_results()`  [INFERRED]
  docs/verification-notes.md → backend/app/repositories/reads.py

## Import Cycles
- None detected.

## Communities (174 total, 28 thin omitted)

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

### Community 7 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.18
Nodes (11): 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit, 3.7 Race control, 3.7a Gear and brake under braking (found in Phase 6) (+3 more)

### Community 8 - "test_events.py"
Cohesion: 0.07
Nodes (28): pick_records(), write_samples(), build_event(), canonical_json(), Envelope, EventType, make_event_id(), test_committed_samples_match_what_the_producer_builds() (+20 more)

### Community 9 - "producer/app/main.py"
Cohesion: 0.09
Nodes (8): Command, Settings, JsonFormatter, main(), StartArgs, effective_speed(), _Stopped, test_requested_speed_is_clamped_to_the_publish_cap()

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "Skeleton"
Cohesion: 0.08
Nodes (58): Task 5: Engineer Overview, Task 6: Driver page, LapAnalysis, PaceRow, ConversationProps, Examples(), ChartPanel, DriverLapsCard() (+50 more)

### Community 12 - "schemas/analytics.py"
Cohesion: 0.09
Nodes (29): _context(), driver_comparison(), lap_analysis(), race_events_endpoint(), ClassifiedLap, ComparedLap, ComparedLaps, ComparedZone (+21 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.10
Nodes (24): apply_migrations(), main(), migration_files(), empty_database(), kafka_bootstrap(), kafka_topics(), migrated_database(), synthetic_race_db() (+16 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.13
Nodes (18): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+10 more)

### Community 20 - "package.json"
Cohesion: 0.06
Nodes (43): devDependencies, eslint@10.16.0, @eslint/js@10.0.1, eslint-plugin-react-hooks@7.1.1, globals@17.14.0, jsdom@29.1.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 (+35 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.06
Nodes (18): DatabaseUnavailable, DeliveryFailed, BatchResult, FakeConsumer, FakeDeadLetters, FakeKafkaMessage, FakeProcessor, FakeStatus (+10 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "AssistantPanel.tsx"
Cohesion: 0.20
Nodes (17): Task 9: Full-page Assistant, shared conversation components, navigation, AssistantPanel(), CloseIcon(), ExpandIcon(), PANEL, Composer(), onKeyDown(), send() (+9 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.11
Nodes (22): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+14 more)

### Community 25 - "analysis.py"
Cohesion: 0.16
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

### Community 47 - "Card"
Cohesion: 0.10
Nodes (43): Task 9: Race story, Teammate battles, Highlights, Task 7: Driver Comparison page, Comparison, StoryKind, StoryMoment, AskAboutThis(), CornersCard(), metres() (+35 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.09
Nodes (39): main(), execute(), done(), ToolEnv, ToolOutcome, declarations(), call(), env() (+31 more)

### Community 51 - "errors.py"
Cohesion: 0.27
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "test_laps.py"
Cohesion: 0.09
Nodes (40): classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), derive_race_periods(), close() (+32 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.11
Nodes (17): Caps, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota, OverloadMemory (+9 more)

### Community 54 - "GapChart.tsx"
Cohesion: 0.15
Nodes (29): Task 7: Position chart and Gap chart, ProgressDriver, ProgressPoint, StintBar, DASH, Emphasised, isOut(), label() (+21 more)

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.07
Nodes (37): braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events(), robust_scale() (+29 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.06
Nodes (62): classify_error(), http_options(), ModelTurn, ModelUnavailable, parse_turn(), QuotaExceeded, APITimeoutError, body_429() (+54 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "preferences.tsx"
Cohesion: 0.09
Nodes (24): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, RaceProgress, asPersona(), asTheme(), deviceTheme(), PreferencesContext, PreferencesProvider(), readStored() (+16 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "takeaways.py"
Cohesion: 0.14
Nodes (21): _classified(), _closest_teammates(), _count(), display_name(), _engineer(), _fan(), _finish_lap(), _item() (+13 more)

### Community 61 - "vitest"
Cohesion: 0.07
Nodes (36): shouldRetry(), login, Probe(), baseRoutes, routes, routes, STEP, routes (+28 more)

### Community 64 - "detector.py"
Cohesion: 0.14
Nodes (14): AlignedPair, LapTrace, detect_driver(), DriverResult, race_situation(), _round(), _row(), _scaled_distance() (+6 more)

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
Cohesion: 0.11
Nodes (41): Task 9: The shell (header, race strip, lap slider, race moment), Task 5: Frontend data, persona split and linked selection, File structure, Task 10: Admin page, Task 11: Browser check, screenshots and docs, Task 9: Replay / Telemetry page, apiGet(), Evidence (+33 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.09
Nodes (42): run_order(), fastest_lap(), _laps_by_driver(), laps_completed_at(), latest_message(), OrderRow, _parse(), race_start() (+34 more)

### Community 72 - "test_ai_streaming.py"
Cohesion: 0.13
Nodes (18): _error_frame(), sse(), start_stream(), frames(), ApiError, parse(), test_a_failure_after_steps_becomes_an_error_frame(), run() (+10 more)

### Community 73 - "BehindThisAnswer.tsx"
Cohesion: 0.16
Nodes (20): StepName, BehindThisAnswer(), count(), dataUsedText(), duration(), FILL, Kind, KIND (+12 more)

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.04
Nodes (67): Task 8: Tyre strategy and Sector heat map, AiExamples, AiQuery, Anomaly, AnomalyContext, ClassifiedLap, ComparedLap, ComparedLaps (+59 more)

### Community 76 - "telemetry.py"
Cohesion: 0.13
Nodes (12): lttb_indices(), get_telemetry(), _without_placeholders(), invalid(), test_a_braking_dip_survives_heavy_downsampling(), test_missing_values_do_not_break_selection(), test_output_has_exactly_the_threshold_number_of_increasing_indices(), test_short_series_are_returned_whole() (+4 more)

### Community 77 - "dev.py"
Cohesion: 0.07
Nodes (26): 15. Local development and CI, ai_eval(), ai_examples(), ai_module(), backfill(), cloud_env(), command(), down() (+18 more)

### Community 78 - "test_api_anomalies.py"
Cohesion: 0.12
Nodes (18): admin(), anomalies(), client(), db(), fresh_login_limit(), run(), test_a_run_for_an_unknown_session_is_not_found(), test_a_second_run_while_one_is_running_is_a_conflict() (+10 more)

### Community 79 - "typing"
Cohesion: 0.20
Nodes (8): race_sector_summary(), racing_laps(), sector_summary(), lap(), test_racing_laps_leave_out_lap_one_pit_laps_and_neutralised_laps(), test_sector_summary_gives_best_median_top_speed_and_field_best(), test_top_speed_uses_every_lap_not_just_racing_laps(), Task 5: Tools `get_circuit_profile` and `get_sector_benchmark`

### Community 80 - "numpy"
Cohesion: 0.09
Nodes (28): _clean_floats(), compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary() (+20 more)

### Community 81 - "test_distance.py"
Cohesion: 0.14
Nodes (23): align(), braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), _on_grid(), segment_deltas() (+15 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.09
Nodes (36): answer(), api(), app_and_model(), ask(), calls(), Model, frames(), stream() (+28 more)

### Community 83 - "browser_check.py"
Cohesion: 0.12
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.15
Nodes (14): KnowledgeArgs, KnowledgeTopic, load_topic(), lookup_knowledge(), test_each_persona_features_one_question_per_segment_for_any_session(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens() (+6 more)

### Community 85 - "message_handler.py"
Cohesion: 0.14
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 86 - "format.ts"
Cohesion: 0.09
Nodes (37): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), Task 8: Anomalies list and detail, AnomalyList, OrderEntry, Severity, Detail(), Fact(), GONE (+29 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.14
Nodes (21): asserts_fault(), Golden, Score, score(), select(), summary(), golden(), test_a_correct_answer_with_the_right_tool_passes() (+13 more)

### Community 88 - "test_anomaly_detector.py"
Cohesion: 0.14
Nodes (21): detect_session(), execute_run(), RunOutcome, start_run(), anomalies(), detected(), laps_with(), one() (+13 more)

### Community 89 - "auth/admin.py"
Cohesion: 0.09
Nodes (7): auth_settings(), AuthSettings, not_configured(), require_admin(), login(), _age(), health()

### Community 90 - "load_context"
Cohesion: 0.14
Nodes (16): load_context(), key_takeaways(), _official_order(), pace(), _pace(), race_progress(), race_state(), acronym() (+8 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "base.py"
Cohesion: 0.17
Nodes (10): declaration(), register(), Tool, _after(), AnomalyArgs, RaceEventArgs, run_race_event(), LapTimesArgs (+2 more)

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.09
Nodes (17): hash_password(), main(), verify_password(), create_token(), InvalidToken, verify_token(), test_admin_access_is_unavailable_when_it_is_not_configured(), Clock (+9 more)

### Community 94 - "api-fixtures.ts"
Cohesion: 0.06
Nodes (31): AnswerTrace, RaceStory, Takeaways, aiAnswer, anomaly, anomalyItem, anomalyList, anomalyListEmpty (+23 more)

### Community 95 - "corners.py"
Cohesion: 0.22
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "assistantState.test.tsx"
Cohesion: 0.10
Nodes (20): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, App() (+12 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "SpeedChart.tsx"
Cohesion: 0.19
Nodes (16): Telemetry, AXIS_LINE, Props, SPEED_TICKS, SpeedChart(), TICK, side(), CARD_SURFACE (+8 more)

### Community 99 - "ReplayControlCard.tsx"
Cohesion: 0.07
Nodes (53): Task 7: Frontend API layer: types, SSE client and assistant state, Task 4: Frontend foundation: API layer, admin token, nav row, shared UI, stacked chart, ApiError, apiPost(), apiStream(), handle(), Params, parseFrame() (+45 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "psycopg_pool"
Cohesion: 0.17
Nodes (7): RunActive, main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 103 - "session_cache.py"
Cohesion: 0.22
Nodes (6): cached(), clear(), fingerprint(), test_a_result_is_reused_until_the_row_counts_change_or_the_ttl_passes(), test_kinds_do_not_share_entries_and_an_unknown_session_is_not_kept(), test_pace_is_computed_once_per_unchanged_session()

### Community 104 - "client_ip"
Cohesion: 0.32
Nodes (7): client_ip(), make_request(), test_a_configured_header_that_is_missing_falls_back_to_the_socket_address(), test_a_list_valued_header_uses_its_first_address(), test_no_socket_address_and_no_header_gives_unknown(), test_the_configured_header_wins_over_the_socket_address(), test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers()

### Community 105 - "CommandQueue"
Cohesion: 0.23
Nodes (9): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_heartbeat_creates_then_updates_the_producer_status(), test_oldest_pending_command_is_handled_first_and_its_result_recorded() (+1 more)

### Community 106 - "check"
Cohesion: 0.23
Nodes (11): check(), extract_numbers(), _matches(), Number, _values(), test_an_answer_built_from_tool_numbers_is_verified(), test_an_answer_without_numbers_is_trivially_verified(), test_identifiers_are_not_claims() (+3 more)

### Community 107 - "context_block"
Cohesion: 0.08
Nodes (23): AiContext, build_context(), cached_context(), context_block(), _display_name(), DriverRefError, _norm(), resolve_driver() (+15 more)

### Community 108 - "controllers/admin.py"
Cohesion: 0.21
Nodes (10): get_anomaly(), _item(), list_anomalies(), AccessToken, Anomaly, AnomalyList, DetectionRequest, DetectionRun (+2 more)

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.07
Nodes (16): ConsumerSettings, consumer_config(), ConsumerWorker, main(), DeadLetterPublisher, ConsumerStatusStore, DeadLetter, committed() (+8 more)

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

### Community 116 - "synthetic_race.py"
Cohesion: 0.21
Nodes (10): driver(), _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race() (+2 more)

### Community 117 - "test_api_state.py"
Cohesion: 0.12
Nodes (3): client(), test_a_session_without_laps_answers_lap_zero(), test_bad_moments_are_refused()

### Community 118 - "verification-notes.md"
Cohesion: 0.09
Nodes (17): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters, How a replay works, Modes (+9 more)

### Community 119 - "Verification notes"
Cohesion: 0.18
Nodes (11): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 4. Derived thresholds, 5. Fixtures, 7. Still to verify (+3 more)

### Community 120 - "lap_times"
Cohesion: 0.22
Nodes (12): lap_times(), _acronym(), lap_time_text(), laps_word(), _moment(), race_story(), acr(), lap() (+4 more)

### Community 121 - "not_found"
Cohesion: 0.10
Nodes (25): get_drivers(), get_laps(), get_pace(), get_race_progress(), get_results(), get_sectors(), get_session(), get_state() (+17 more)

### Community 122 - "service.py"
Cohesion: 0.07
Nodes (21): _brief(), Example, generate(), main(), saved_examples(), GeminiClient, ModelClient, AiSettings (+13 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.11
Nodes (15): _answer(), examples(), query(), query_stream(), AiAnswer, AiExamples, AiQuery, ExampleItem (+7 more)

### Community 132 - "test_race_progress.py"
Cohesion: 0.19
Nodes (9): progress_points(), stint_bars(), is_continuation(), stints_by_driver(), st(), test_a_pit_lane_pass_merges_into_one_bar(), test_a_used_set_fitted_at_a_real_stop_keeps_its_age(), test_points_stop_when_a_car_retires() (+1 more)

### Community 133 - "test_api_ai_examples.py"
Cohesion: 0.12
Nodes (8): clean_log(), client(), db(), log_row(), test_a_saved_example_brings_its_tools_checks_and_trace(), test_bad_requests(), test_examples_come_with_saved_answers_only_when_verified_current_and_for_this_persona(), test_null_token_counts_do_not_break_a_saved_example()

### Community 134 - "test_api_reads.py"
Cohesion: 0.12
Nodes (10): client(), error_code(), fixture_samples(), test_a_lap_returns_exactly_its_samples_in_time_order(), test_a_time_window_is_returned_and_capped_at_the_replay_clock(), test_replay_status_brings_producer_consumer_and_progress_together(), test_unbounded_or_invalid_telemetry_queries_are_rejected(), test_unknown_lap_is_a_404() (+2 more)

### Community 135 - "repositories/anomalies.py"
Cohesion: 0.19
Nodes (7): run_anomalies(), complete_run(), fail_run(), insert_run(), list_anomalies(), RunNotRunning, runs()

### Community 136 - "agent_loop.py"
Cohesion: 0.06
Nodes (25): AgentLoop, intent_of(), LoopResult, _problem_message(), QuotaStore, Grounding, first_message(), regrounding_message() (+17 more)

### Community 137 - "race.py"
Cohesion: 0.16
Nodes (11): lap_range(), _blue_flag(), RaceControlArgs, RaceResultArgs, run_control(), run_result(), RunningOrderArgs, cars_in() (+3 more)

### Community 138 - "controllers/admin.py"
Cohesion: 0.16
Nodes (9): _command_args(), get_producer_command(), queue_producer_command(), run_anomaly_detection(), CommandQueued, ProducerCommand, ProducerCommandRequest, ResumeArgs (+1 more)

### Community 139 - "test_api_overview.py"
Cohesion: 0.13
Nodes (3): client(), test_pace_matches_the_classified_laps(), test_pace_unknown_session_is_404()

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.10
Nodes (19): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 5.1 Personas, 5.2 Themes (+11 more)

### Community 142 - "Header.tsx"
Cohesion: 0.07
Nodes (38): Driver, AnomalyFilters(), change(), setList(), SEVERITY_LABEL, FILTER_KEYS, PAGE_SIZE, ParsedFilters (+30 more)

### Community 143 - "ReplayStatusCard.tsx"
Cohesion: 0.18
Nodes (18): ReplayStatus, DataTrustCard(), PROVENANCE, DOT, PipelineRows(), PipelineStatus(), Row(), Tone (+10 more)

### Community 144 - "test_api_producer.py"
Cohesion: 0.22
Nodes (16): admin(), clean_tables(), client(), db(), post(), producer_alive(), test_command_result_is_reported(), test_commands_need_an_admin_token() (+8 more)

### Community 145 - "Review Focus"
Cohesion: 0.22
Nodes (8): test_a_car_missing_its_latest_lap_is_not_called_retired(), Global Constraints, Phase 8 · Slice 1 (the frame) Implementation Plan, Review Focus, Task 11: The assistant panel, Task 12: Browser check, saved examples, docs, Task 1: Race state at a lap (pure analytics), Task 8: Base components and formats

### Community 146 - "trace.ts"
Cohesion: 0.21
Nodes (15): test_every_card_id_has_a_card_line(), Task 3: Assistant card plumbing (both stacks), CardId, ProgressEvent, TimelineStep, AskAboutThisProps, toolLabel(), formatArguments() (+7 more)

### Community 149 - "LapClass"
Cohesion: 0.15
Nodes (16): select_laps(), LapClass, _driver_row(), _is_clean(), pace_table(), _stint_pace(), _median(), race_events() (+8 more)

### Community 151 - "StackedChart.tsx"
Cohesion: 0.19
Nodes (16): AXIS_LINE, ChartMarker, ChartSeries, formatValue(), formatX(), labelledMarkers(), MARGIN, Props (+8 more)

### Community 152 - "assistant/labels.ts"
Cohesion: 0.18
Nodes (13): Task 8: "Behind this answer" and live progress, Persona, joinList(), PERSONA_LABELS, stepLabel(), TOOL_CATALOGUE, TOOL_LABELS, Check() (+5 more)

### Community 153 - "assistant.tsx"
Cohesion: 0.15
Nodes (11): ExampleItem, HistoryTurn, Page, SavedAnswer, Assistant, AssistantContext, dockedNow(), errorText() (+3 more)

### Community 154 - "TeammateBattlesCard.tsx"
Cohesion: 0.26
Nodes (14): SessionResult, acronym(), Classification(), gapText(), Podium(), ResultCard(), acronym(), Car() (+6 more)

### Community 155 - "AnswerView.tsx"
Cohesion: 0.23
Nodes (12): AnswerView(), Chevron(), Fold(), PlainFold(), NoticeIcon(), TurnView(), Block, blocksOf() (+4 more)

### Community 156 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 157 - "AssistantPanel.test.tsx"
Cohesion: 0.16
Nodes (10): Next: the remaining pages (cut scope), pageOf(), apiError(), dockedPanel(), examplesEngineer, json(), older, routes (+2 more)

### Community 158 - "circuit_profile"
Cohesion: 0.28
Nodes (7): circuit_profile(), full_throttle_stretches(), speed_class(), test_a_full_throttle_run_needs_300_m(), test_speed_classes_follow_the_bands(), test_straights_say_which_corner_they_follow_and_zones_without_a_minimum_are_skipped(), test_zones_without_turn_labels_keep_their_zone_names()

### Community 159 - "gemini.ts"
Cohesion: 0.31
Nodes (7): env(), failure(), FORWARDED_HEADERS, GET(), POST(), relay(), sameSecret()

### Community 161 - "11. AI Race Engineer assistant"
Cohesion: 0.20
Nodes (10): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.4a Domain knowledge (curated, no vector database), 11.6 Response contract, 11.7 Grounding check, 11.8 Quota and abuse controls (+2 more)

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

### Community 167 - "repositories/producer.py"
Cohesion: 0.36
Nodes (3): get_command(), insert_command(), producer_alive()

### Community 168 - "AssistantPage.test.tsx"
Cohesion: 0.36
Nodes (6): AiAnswer, fullPage(), json(), lapAnswer, routes(), stubWidth()

### Community 169 - "AdminPage.test.tsx"
Cohesion: 0.36
Nodes (5): answer(), apiError(), baseRoutes, json(), queued()

### Community 170 - "Handoff: Phase 8 after the AI assistant slice"
Cohesion: 0.29
Nodes (6): Deploying the AI slice (in this order; see `docs/deployment.md` → this slice), Done, Handoff: Phase 8 after the AI assistant slice, Hard rules (owner), How to run things, Production (live since 2026-12-01)

### Community 172 - "RunningOrderCard.test.tsx"
Cohesion: 0.47
Nodes (5): bodyRows(), pitted, renderCard(), rowOf(), table()

## Knowledge Gaps
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Task 3: Assistant card plumbing (both stacks)` connect `trace.ts` to `useDashboard`, `context_block`, `schemas/analytics.py`, `Card`, `lap_times`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `useDashboard()` (e.g. with `Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status)` and `Task 9: The shell (header, race strip, lap slider, race moment)`) actually correct?**
  _`useDashboard()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `AskAboutThis()` connect `Card` to `assistantState.test.tsx`, `ReplayControlCard.tsx`, `useDashboard`, `Skeleton`, `types.ts`, `Header.tsx`, `ReplayStatusCard.tsx`, `trace.ts`, `format.ts`, `GapChart.tsx`, `assistant.tsx`, `TeammateBattlesCard.tsx`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Why does `Review Focus` connect `Review Focus` to `preferences.tsx`, `useDashboard`, `agent_loop.py`, `test_api_state.py`, `format.ts`, `test_ai_golden.py`, `not_found`, `service.py`, `base.py`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._