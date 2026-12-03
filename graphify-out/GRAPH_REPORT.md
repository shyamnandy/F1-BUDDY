# Graph Report - F1-BUDDY  (2026-12-03)

## Corpus Check
- 432 files · ~451,329 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 10, .example 4, .ini 2)

## Summary
- 4215 nodes · 11776 edges · 199 communities (163 shown, 36 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 629 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `05957240`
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
- json
- replay_engine.py
- with
- useCut
- readableOn
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md
- environment
- psycopg
- schemas/events.py
- package.json
- test_consumer_worker.py
- kafka-init
- assistant.tsx
- LapSlider.tsx
- run_compare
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
- context.py
- backend-integration
- api.py
- uuid
- compilerOptions
- Card
- test_race_state.py
- test_ai_streaming.py
- detector.py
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
- race.py
- re
- test_ai_golden.py
- test_anomaly_detector.py
- controllers/anomalies.py
- load_context
- postgres
- BehindThisAnswer.tsx
- test_api_anomalies.py
- api-fixtures.ts
- corners.py
- AnomalyDetailCard.tsx
- Page Layout Patterns
- format.ts
- ReplayControlCard.tsx
- Loading States
- RacePeriod
- session_cache.py
- test_ai_llm_client.py
- auth/admin.py
- LapClass
- comparison.py
- ConsumerWorker
- Component Patterns
- test_consumer_kafka.py
- Design System Specifications
- test_health.py
- SF Symbols Integration
- Form Design Patterns
- Deployment
- record_fixtures.py
- base.py
- test_api_state.py
- reads.py
- raceNumbers.ts
- client_ip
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
- view.ts
- Phase 8 design: the dashboard, two personas and the race engineer panel
- race_story.py
- synthetic_race.py
- test_api_producer.py
- run.py
- Live demo redesign: new frame, Live mode, Compare (design)
- RaceMoment
- test_ai_context.py
- useDashboard
- client.ts
- ingest.py
- raceClock.test.ts
- schemas/analytics.py
- backend/README.md
- assistant.tsx
- circuit_profile
- gemini.ts
- ToolEnv
- 11. AI Race Engineer assistant
- 6. Kafka
- 9. Analytics engine (deterministic Python, numpy)
- Sidebar.tsx
- vercel.json
- tests/conftest.py
- passwords.py
- urlState.test.tsx
- AdminPage.test.tsx
- Handoff: Phase 8 after the AI assistant slice
- circuit.py
- test_events.py
- repositories/producer.py
- Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan
- health.py
- FakeKafkaMessage
- Frontend Design
- ComparePage.tsx
- test_control_plane.py
- Backend
- build_context
- Live Demo Redesign Implementation Plan
- AiContext
- resolve_driver
- rivalries.ts
- Global constraints
- producer/app/main.py
- replay.py
- Part A — Frame (spec §7.1–§7.3, §7.5)
- lap_numbers
- Pace
- RaceProgress
- RaceState
- RaceStory
- Sectors
- Takeaways

## God Nodes (most connected - your core abstractions)
1. `useDashboard()` - 84 edges
2. `Card()` - 82 edges
3. `ErrorState()` - 69 edges
4. `Skeleton()` - 68 edges
5. `AskAboutThis()` - 65 edges
6. `retryFor()` - 64 edges
7. `Badge()` - 61 edges
8. `react` - 61 edges
9. `vitest` - 58 edges
10. `EmptyState()` - 54 edges

## Surprising Connections (you probably didn't know these)
- `Task 4: Frontend foundation: API layer, admin token, nav row, shared UI, stacked chart` --references--> `Params`  [INFERRED]
  docs/superpowers/plans/2026-12-02-phase8-remaining-pages.md → frontend/src/api/client.ts
- `Task 10: "Ask about this" on every card` --references--> `CardId`  [INFERRED]
  docs/superpowers/plans/2026-12-02-phase8-ai-assistant-slice.md → frontend/src/api/types.ts
- `Task B1: `cut_session` helper` --references--> `cut_session()`  [INFERRED]
  docs/superpowers/plans/2026-12-03-live-demo-redesign.md → backend/app/analytics/cutoff.py
- `12. Running order and the official result (Phase 8, 2026-11-30)` --references--> `session_results()`  [INFERRED]
  docs/verification-notes.md → backend/app/repositories/reads.py
- `7.6 Compare page` --references--> `readableOn()`  [INFERRED]
  docs/superpowers/specs/2026-12-03-live-demo-redesign-design.md → frontend/src/utils/colour.ts

## Import Cycles
- None detected.

## Communities (199 total, 36 thin omitted)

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
Cohesion: 0.09
Nodes (22): 11. AI assistant: live checks and golden eval (Phase 7, 2026-11-30), 12. Running order and the official result (Phase 8, 2026-11-30), 14. Fan Overview endpoints (Phase 8 slice 2A, 2026-12-01), 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges (+14 more)

### Community 8 - "json"
Cohesion: 0.23
Nodes (5): test_the_whole_field_fits_in_one_benchmark_call(), pick_records(), write_samples(), test_committed_samples_match_what_the_producer_builds(), test_weather_sample_skips_placeholder_rows()

### Community 9 - "replay_engine.py"
Cohesion: 0.12
Nodes (15): fill_missing(), parse_timestamp(), quality_flags(), _Stopped, test_impossible_values_are_flagged(), test_missing_fields_become_null_and_zero_stays_zero(), test_missing_values_are_not_flagged(), test_normal_sample_has_no_flags() (+7 more)

### Community 10 - "with"
Cohesion: 0.25
Nodes (14): steps, steps, steps, steps, steps, steps, name, run (+6 more)

### Community 11 - "useCut"
Cohesion: 0.11
Nodes (35): Next: Thursday feedback, then interview prep, LapAnalysis, useCompareData(), DriverStintsCard(), DriverSummaryCard(), Fact(), placeText(), resultText() (+27 more)

### Community 12 - "readableOn"
Cohesion: 0.25
Nodes (13): DriverCardSelect(), optionLabel(), Props, teamTones(), CARD_SURFACE, contrast(), luminance(), mix() (+5 more)

### Community 17 - "environment"
Cohesion: 0.13
Nodes (15): KAFKA_ADVERTISED_LISTENERS, KAFKA_AUTO_CREATE_TOPICS_ENABLE, KAFKA_CONTROLLER_LISTENER_NAMES, KAFKA_CONTROLLER_QUORUM_VOTERS, KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS, KAFKA_HEAP_OPTS, KAFKA_INTER_BROKER_LISTENER_NAME, KAFKA_LISTENER_SECURITY_PROTOCOL_MAP (+7 more)

### Community 18 - "psycopg"
Cohesion: 0.14
Nodes (17): apply_migrations(), main(), migration_files(), empty_database(), synthetic_race_db(), recorded_versions(), test_already_applied_migrations_are_skipped(), test_applies_pending_migrations_in_numeric_order_and_records_them() (+9 more)

### Community 19 - "schemas/events.py"
Cohesion: 0.13
Nodes (18): CarDataPayload, DriverPayload, LapPayload, Payload, PitPayload, RaceControlPayload, SessionPayload, SessionResultPayload (+10 more)

### Community 20 - "package.json"
Cohesion: 0.05
Nodes (52): dependencies, react@19.3.1, react-dom@19.3.1, react-is@19.3.1, react-router@8.5.3, recharts@3.11.3, @tanstack/react-query@5.108.4, devDependencies (+44 more)

### Community 21 - "test_consumer_worker.py"
Cohesion: 0.08
Nodes (17): DeliveryFailed, BatchResult, DeadLetter, FakeConsumer, FakeDeadLetters, FakeProcessor, FakeStatus, make() (+9 more)

### Community 22 - "kafka-init"
Cohesion: 0.18
Nodes (12): depends_on, command, depends_on, restart, kafka, postgres, condition, depends_on (+4 more)

### Community 23 - "assistant.tsx"
Cohesion: 0.12
Nodes (28): Task 9: Full-page Assistant, shared conversation components, navigation, Sparkle(), AssistantPanel(), CloseIcon(), ExpandIcon(), PANEL, Composer(), onKeyDown() (+20 more)

### Community 24 - "LapSlider.tsx"
Cohesion: 0.14
Nodes (18): PeriodSpan, clamp(), Draft, LapSlider(), at(), commit(), release(), scrub() (+10 more)

### Community 25 - "run_compare"
Cohesion: 0.23
Nodes (10): _brief(), _channel_lap(), CompareArgs, _faster(), LapArgs, _report(), run_compare(), gain() (+2 more)

### Community 26 - "Broker and client configuration"
Cohesion: 0.50
Nodes (3): Broker and client configuration, Client settings (Phases 2 and 3), Local broker (`docker-compose.yml`)

### Community 27 - "Kafka topics"
Cohesion: 0.50
Nodes (3): Aiven (cloud, Phase 9), Kafka topics, Local (Docker Compose)

### Community 33 - "producer/app/main.py"
Cohesion: 0.11
Nodes (4): Control, Pacer, ReplayEngine, TokenBucket

### Community 34 - "RunRepository"
Cohesion: 0.11
Nodes (23): ActiveRunExists, Checkpoint, _one_active_run_guard, Run, RunRepository, new_run(), test_a_new_run_starts_and_a_second_active_run_is_refused(), test_a_restarting_worker_leaves_another_producers_active_run_alone() (+15 more)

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
Cohesion: 0.12
Nodes (17): client_config(), connection_config(), DeliveryFailed, KafkaPublisher, _log_error(), _log_throttle(), missing_topics(), FakeProducer (+9 more)

### Community 39 - "backend-dev"
Cohesion: 0.24
Nodes (10): environment, profiles, volumes, working_dir, DATABASE_URL, PYTHONDONTWRITEBYTECODE, TEST_DATABASE_URL, TEST_KAFKA_BOOTSTRAP (+2 more)

### Community 40 - "psycopg"
Cohesion: 0.16
Nodes (25): BatchProcessor, Message, kafka_bootstrap(), kafka_topics(), migrated_database(), pool(), recorded_race_db(), car_events() (+17 more)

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
Cohesion: 0.09
Nodes (43): ComparedLap, Comparison, ComparisonMode, Segment, AXIS_LINE, ChartMarker, ChartPanel, ChartSeries (+35 more)

### Community 48 - "jobs"
Cohesion: 0.17
Nodes (11): jobs, producer-unit, render-image, name, on, pull_request, push, name (+3 more)

### Community 49 - "Challenges"
Cohesion: 0.50
Nodes (3): Challenges, Data source (OpenF1), Engineering

### Community 50 - "test_ai_tools.py"
Cohesion: 0.09
Nodes (41): call(), error(), test_a_chosen_driver_gets_ranks_and_gaps_to_the_field_best(), test_a_lap_after_the_cut_cant_be_analysed(), test_a_lap_beyond_the_race_is_an_error_result(), test_a_lap_range_uses_its_clean_laps(), test_a_lap_without_a_driver_is_refused(), test_a_penalty_for_ignoring_blue_flags_is_not_hidden_with_the_blue_flags() (+33 more)

### Community 51 - "errors.py"
Cohesion: 0.18
Nodes (6): envelope(), install(), _api_error(), _http(), _unexpected(), _validation()

### Community 52 - "test_laps.py"
Cohesion: 0.09
Nodes (34): select_laps(), classify_laps(), Completeness, completeness(), lap_windows(), LapRow, _overlaps(), _median() (+26 more)

### Community 53 - "test_ai_quota.py"
Cohesion: 0.08
Nodes (18): EvalQuota, Caps, choose_model(), mark_exhausted(), pacific_day(), record_call(), _state(), DbQuota (+10 more)

### Community 54 - "GapChart.tsx"
Cohesion: 0.14
Nodes (30): Task 7: Position chart and Gap chart, ProgressDriver, ProgressPoint, StintBar, DASH, Emphasised, isOut(), label() (+22 more)

### Community 55 - "test_anomaly_methods.py"
Cohesion: 0.07
Nodes (38): _row(), braking_onset_shifts(), braking_samples(), _describe(), explain(), Finding, lap_time_outliers(), lift_events() (+30 more)

### Community 56 - "test_ai_loop.py"
Cohesion: 0.12
Nodes (39): QuotaExceeded, answer(), calls(), fake_clock(), loop(), Model, Quota, test_a_blocked_response_is_a_problem_outcome_and_a_failed_tool_is_counted() (+31 more)

### Community 57 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 58 - "preferences.tsx"
Cohesion: 0.08
Nodes (32): App(), queryClient, AssistantProvider(), asPersona(), asTheme(), deviceTheme(), PreferencesContext, PreferencesProvider() (+24 more)

### Community 59 - "kafka-init"
Cohesion: 0.33
Nodes (6): TOPICS, entrypoint, environment, image, restart, kafka-init

### Community 60 - "takeaways.py"
Cohesion: 0.14
Nodes (21): _classified(), _closest_teammates(), _count(), display_name(), _engineer(), _fan(), _finish_lap(), _item() (+13 more)

### Community 61 - "vitest"
Cohesion: 0.05
Nodes (53): LAP_FILTER_DELAY_MS, SETTLE_MS, ASSISTANT_PANEL_ID, baseRoutes, routes, routes, fullPage(), json() (+45 more)

### Community 64 - "context.py"
Cohesion: 0.09
Nodes (26): cut_session(), before_end(), lap_end_time(), _parse(), _context(), driver_comparison(), lap_analysis(), race_events_endpoint() (+18 more)

### Community 65 - "backend-integration"
Cohesion: 0.50
Nodes (4): defaults, name, runs-on, backend-integration

### Community 66 - "api.py"
Cohesion: 0.11
Nodes (29): CheckpointState, ConsumerState, Driver, Evidence, FastestLap, OrderEntry, PaceRow, PeriodSpan (+21 more)

### Community 68 - "uuid"
Cohesion: 0.12
Nodes (13): car_rows(), FixtureFetcher, load(), RecordingPublisher, FakeTime, setup(), test_a_failed_delivery_fails_the_run_and_leaves_the_checkpoint_behind(), test_a_restarted_run_continues_after_its_checkpoint() (+5 more)

### Community 69 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+7 more)

### Community 70 - "Card"
Cohesion: 0.08
Nodes (82): Task 8: Tyre strategy and Sector heat map, Task 9: Race story, Teammate battles, Highlights, Task C3: Cards cut or locked, Task 4: One retry rule for every ErrorState; KpiCard shows what it has, SectorDriver, AnomalyListCard(), AnomalySegmentCard(), AskAboutThis() (+74 more)

### Community 71 - "test_race_state.py"
Cohesion: 0.08
Nodes (45): fastest_lap(), is_continuation(), lap_times(), _laps_by_driver(), laps_completed_at(), latest_message(), OrderRow, _parse() (+37 more)

### Community 72 - "test_ai_streaming.py"
Cohesion: 0.15
Nodes (15): _error_frame(), sse(), start_stream(), frames(), parse(), test_a_failure_after_steps_becomes_an_error_frame(), test_a_frame_is_an_event_line_and_a_json_data_line(), test_a_quiet_wait_sends_keepalive_comments() (+7 more)

### Community 73 - "detector.py"
Cohesion: 0.15
Nodes (11): LapTrace, detect_driver(), detect_session(), DriverResult, race_situation(), _round(), _scaled_distance(), _segment() (+3 more)

### Community 74 - "healthcheck"
Cohesion: 0.27
Nodes (10): interval, retries, start_period, test, timeout, healthcheck, image, ports (+2 more)

### Community 75 - "types.ts"
Cohesion: 0.04
Nodes (55): AnomalyContext, ClassifiedLap, CommandQueued, ComparedLaps, ComparedZone, ComparisonTrace, Conditions, Consistency (+47 more)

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
Cohesion: 0.24
Nodes (8): race_sector_summary(), racing_laps(), sector_summary(), lap(), test_racing_laps_leave_out_lap_one_pit_laps_and_neutralised_laps(), test_sector_summary_gives_best_median_top_speed_and_field_best(), test_top_speed_uses_every_lap_not_just_racing_laps(), Task 5: Tools `get_circuit_profile` and `get_sector_benchmark`

### Community 80 - "numpy"
Cohesion: 0.21
Nodes (13): lap_report(), _max(), brake_onsets(), full_throttle_share(), gear_usage(), rpm_by_gear(), zone_metrics(), make_lap() (+5 more)

### Community 81 - "test_distance.py"
Cohesion: 0.12
Nodes (24): align(), AlignedPair, braking_zones(), build_trace(), cumulative_distance(), _fill(), _interp_valid(), _on_grid() (+16 more)

### Community 82 - "test_api_ai.py"
Cohesion: 0.06
Nodes (50): RateLimiter, answer(), api(), app_and_model(), ask(), calls(), Model, frames() (+42 more)

### Community 83 - "browser_check.py"
Cohesion: 0.12
Nodes (6): badge_in_assistant(), count_state_requests(), expectations(), in_view(), main(), strip_text()

### Community 84 - "re"
Cohesion: 0.18
Nodes (13): KnowledgeArgs, KnowledgeTopic, load_topic(), lookup_knowledge(), test_an_unknown_topic_is_rejected(), test_each_topic_names_its_season_review_date_and_sources(), test_each_topic_stays_under_about_800_tokens(), test_lookup_returns_the_topic_marked_as_context_not_evidence() (+5 more)

### Community 85 - "race.py"
Cohesion: 0.14
Nodes (12): compact(), _blue_flag(), RaceControlArgs, RaceResultArgs, run_control(), run_order(), run_result(), RunningOrderArgs (+4 more)

### Community 86 - "re"
Cohesion: 0.18
Nodes (13): check(), extract_numbers(), Grounding, _matches(), Number, _values(), test_each_persona_features_one_question_per_segment_for_any_session(), test_an_answer_built_from_tool_numbers_is_verified() (+5 more)

### Community 87 - "test_ai_golden.py"
Cohesion: 0.14
Nodes (21): asserts_fault(), Golden, Score, score(), select(), summary(), golden(), test_a_correct_answer_with_the_right_tool_passes() (+13 more)

### Community 88 - "test_anomaly_detector.py"
Cohesion: 0.14
Nodes (20): execute_run(), RunOutcome, start_run(), anomalies(), detected(), laps_with(), one(), query() (+12 more)

### Community 89 - "controllers/anomalies.py"
Cohesion: 0.19
Nodes (10): get_anomaly(), _item(), list_anomalies(), AccessToken, Anomaly, AnomalyList, DetectionRequest, DetectionRun (+2 more)

### Community 90 - "load_context"
Cohesion: 0.08
Nodes (31): get_drivers(), get_laps(), get_pace(), get_race_progress(), get_results(), get_sectors(), get_session(), get_state() (+23 more)

### Community 91 - "postgres"
Cohesion: 0.22
Nodes (9): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, ports, profiles, volumes (+1 more)

### Community 92 - "BehindThisAnswer.tsx"
Cohesion: 0.06
Nodes (52): Task 8: "Behind this answer" and live progress, ProgressEvent, StepName, TimelineStep, AnswerView(), Chevron(), Fold(), PlainFold() (+44 more)

### Community 93 - "test_api_anomalies.py"
Cohesion: 0.11
Nodes (12): create_token(), InvalidToken, verify_token(), test_login_returns_a_bearer_token_for_one_hour(), Clock, test_a_fresh_token_verifies(), test_a_malformed_hash_never_verifies(), test_a_token_names_the_admin_and_expires_in_an_hour() (+4 more)

### Community 94 - "api-fixtures.ts"
Cohesion: 0.05
Nodes (34): AnswerTrace, Sectors, Takeaways, aiAnswer, anomaly, anomalyItem, anomalyList, anomalyListEmpty (+26 more)

### Community 95 - "corners.py"
Cohesion: 0.21
Nodes (13): Corner, _fetch_json(), label_zones(), load_corners(), main(), parse_circuit(), Zone, test_distances_are_scaled_to_the_circuit_datas_lap_length() (+5 more)

### Community 96 - "AnomalyDetailCard.tsx"
Cohesion: 0.14
Nodes (24): Task 8: Anomalies list and detail, AnomalyDetailCard(), Detail(), Fact(), GONE, titleOf(), Rows(), FILTER_KEYS (+16 more)

### Community 97 - "Page Layout Patterns"
Cohesion: 0.67
Nodes (3): Content Section with Cards, Hero Section (Landing Page), Page Layout Patterns

### Community 98 - "format.ts"
Cohesion: 0.05
Nodes (68): Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status), Task 10: Admin page, Task 5: Engineer Overview, Task 6: Driver page, Task A3: Stream strip, apiGet(), AiQuery, Anomaly (+60 more)

### Community 99 - "ReplayControlCard.tsx"
Cohesion: 0.07
Nodes (43): Task 4: Frontend foundation: API layer, admin token, nav row, shared UI, stacked chart, AccessToken, CommandName, DetectionCard(), LATEST, LoginCard(), COMMAND_WORD, Entry (+35 more)

### Community 100 - "Loading States"
Cohesion: 0.67
Nodes (3): Loading States, Skeleton Loading, Spinner

### Community 101 - "RacePeriod"
Cohesion: 0.20
Nodes (14): _period(), derive_race_periods(), close(), RacePeriod, _texts(), ts(), message(), periods() (+6 more)

### Community 103 - "session_cache.py"
Cohesion: 0.16
Nodes (10): cached_context(), cached(), clear(), fingerprint(), test_the_cached_context_is_rebuilt_when_the_data_changes(), test_a_cut_pace_table_is_cached_apart_from_the_whole_race(), test_a_result_is_reused_until_the_row_counts_change_or_the_ttl_passes(), test_kinds_do_not_share_entries_and_an_unknown_session_is_not_kept() (+2 more)

### Community 104 - "test_ai_llm_client.py"
Cohesion: 0.10
Nodes (25): classify_error(), http_options(), ModelTurn, ModelUnavailable, parse_turn(), test_a_blocked_answer_comes_back_as_a_message(), test_an_unavailable_model_is_a_503(), APITimeoutError (+17 more)

### Community 105 - "auth/admin.py"
Cohesion: 0.15
Nodes (9): auth_settings(), AuthSettings, not_configured(), require_admin(), verify_password(), login(), ApiError, run() (+1 more)

### Community 106 - "LapClass"
Cohesion: 0.19
Nodes (14): stint_summary(), LapClass, consistency(), theil_sen_slope(), _driver_row(), _is_clean(), pace_table(), _stint_pace() (+6 more)

### Community 107 - "comparison.py"
Cohesion: 0.18
Nodes (11): _clean_floats(), compare(), lap_conditions(), LapInput, _limitations(), standing_limitations(), _sub(), _summary() (+3 more)

### Community 109 - "Component Patterns"
Cohesion: 0.20
Nodes (10): Alerts, Buttons, Cards, Component Patterns, Glass Effect (Optional - Only When Requested), Input Fields, Lists and Tables, Sheets (+2 more)

### Community 110 - "test_consumer_kafka.py"
Cohesion: 0.08
Nodes (17): ConsumerSettings, consumer_config(), main(), DeadLetterPublisher, ConsumerStatusStore, configure_logging(), JsonFormatter, committed() (+9 more)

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
Cohesion: 0.15
Nodes (12): _channel_tool(), run(), ChannelArgs, _selected_laps(), declaration(), execute(), lap_range(), register() (+4 more)

### Community 119 - "reads.py"
Cohesion: 0.15
Nodes (20): drivers(), lap_window(), list_sessions(), race_control_messages(), replay_status(), _rows(), session_detail(), session_results() (+12 more)

### Community 120 - "raceNumbers.ts"
Cohesion: 0.11
Nodes (25): Pace, RaceProgress, build(), Data, HeadData, headToHead(), lapOne(), MetricRow (+17 more)

### Community 121 - "client_ip"
Cohesion: 0.24
Nodes (7): client_ip(), make_request(), test_a_configured_header_that_is_missing_falls_back_to_the_socket_address(), test_a_list_valued_header_uses_its_first_address(), test_no_socket_address_and_no_header_gives_unknown(), test_the_configured_header_wins_over_the_socket_address(), test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers()

### Community 122 - "typing"
Cohesion: 0.07
Nodes (20): LoopResult, main(), _brief(), Example, generate(), main(), saved_examples(), GeminiClient (+12 more)

### Community 131 - "controllers/ai.py"
Cohesion: 0.11
Nodes (16): _answer(), examples(), query(), query_stream(), session_exists(), AiAnswer, AiExamples, AiQuery (+8 more)

### Community 132 - "test_race_progress.py"
Cohesion: 0.23
Nodes (7): progress_points(), stint_bars(), st(), test_a_pit_lane_pass_merges_into_one_bar(), test_a_used_set_fitted_at_a_real_stop_keeps_its_age(), test_points_stop_when_a_car_retires(), test_progress_follows_only_the_laps_stored()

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
Cohesion: 0.11
Nodes (10): AgentLoop, intent_of(), _problem_message(), QuotaStore, ModelClient, done(), ToolOutcome, run() (+2 more)

### Community 137 - "prompts.py"
Cohesion: 0.14
Nodes (17): _earlier_text(), first_message(), regrounding_message(), system_prompt(), _cache_key(), test_a_live_cutoff_gets_its_own_cache_key(), test_a_long_earlier_answer_is_cut_to_1200_characters(), test_a_question_cannot_spell_out_another_requests_cache_key() (+9 more)

### Community 138 - "controllers/admin.py"
Cohesion: 0.16
Nodes (9): _command_args(), get_producer_command(), queue_producer_command(), run_anomaly_detection(), CommandQueued, ProducerCommand, ProducerCommandRequest, ResumeArgs (+1 more)

### Community 139 - "test_api_overview.py"
Cohesion: 0.10
Nodes (8): client(), _order_at(), test_a_cutoff_out_of_range_is_refused(), test_live_pace_reuses_the_assistants_context_instead_of_classifying_again(), test_pace_matches_the_classified_laps(), test_pace_unknown_session_is_404(), test_pace_up_to_a_lap_uses_only_the_laps_run_so_far(), test_sectors_up_to_a_lap_use_only_the_laps_run_so_far()

### Community 140 - "view.ts"
Cohesion: 0.19
Nodes (18): Done, Task 9: The shell (header, race strip, lap slider, race moment), AppShell(), VIEWS, WakingBanner(), useRaceState(), useSlow(), cutPeriods() (+10 more)

### Community 141 - "Phase 8 design: the dashboard, two personas and the race engineer panel"
Cohesion: 0.10
Nodes (19): 10. Slices, 11. Calls I made, and what's left to the builder, 1. Intent, 2. Goals, non-goals, anti-goals, 3. Constraints, 4. Approaches considered, 5.1 Personas, 5.2 Themes (+11 more)

### Community 142 - "race_story.py"
Cohesion: 0.24
Nodes (11): _acronym(), lap_time_text(), laps_word(), _moment(), race_story(), acr(), lap(), small_race() (+3 more)

### Community 143 - "synthetic_race.py"
Cohesion: 0.21
Nodes (10): driver(), _gear_and_rpm(), _lap(), _lap_shape(), brake(), speed(), throttle(), race() (+2 more)

### Community 144 - "test_api_producer.py"
Cohesion: 0.22
Nodes (16): admin(), clean_tables(), client(), db(), post(), producer_alive(), test_command_result_is_reported(), test_commands_need_an_admin_token() (+8 more)

### Community 145 - "run.py"
Cohesion: 0.17
Nodes (7): RunActive, main(), database(), test_a_failed_run_exits_non_zero_with_its_error(), test_an_unknown_session_is_reported(), test_the_command_runs_detection_and_reports_what_it_found(), test_the_database_url_is_required()

### Community 146 - "Live demo redesign: new frame, Live mode, Compare (design)"
Cohesion: 0.12
Nodes (16): 10. Calls made by Claude (correct any), 1. Intent, 2. Goals, 3. Non-goals, 4. Anti-goals (failure even if it works), 5. Constraints, 6. Approaches considered, 7.1 Frame (`AppShell`, `Header`, new `Sidebar`) (+8 more)

### Community 149 - "test_ai_context.py"
Cohesion: 0.15
Nodes (22): cached_cut_context(), cut_ai_context(), _at(), fake_ai(), full_ai(), live_fake_ai(), test_a_cut_at_the_last_lap_is_the_full_context(), test_a_lap_after_the_cutoff_is_refused_with_where_the_race_is() (+14 more)

### Community 151 - "useDashboard"
Cohesion: 0.11
Nodes (38): Task 5: Frontend data, persona split and linked selection, File structure, Task 11: Browser check, screenshots and docs, Task 7: Driver Comparison page, Task 9: Replay / Telemetry page, Frame(), AnomalyFilters(), cancelLap() (+30 more)

### Community 152 - "client.ts"
Cohesion: 0.10
Nodes (22): Task 7: Tokens, preferences (theme and persona), URL state, API client and types, Task 7: Frontend API layer: types, SSE client and assistant state, ApiError, apiPost(), apiStream(), handle(), Params, parseFrame() (+14 more)

### Community 153 - "ingest.py"
Cohesion: 0.14
Nodes (10): _has_placeholder(), add_progress(), ensure_drivers(), ensure_sessions(), identity(), _number(), row_for(), TableSpec (+2 more)

### Community 154 - "raceClock.test.ts"
Cohesion: 0.31
Nodes (7): Anchor, Input, runs(), shown(), useRaceClock(), clock(), Input

### Community 155 - "schemas/analytics.py"
Cohesion: 0.15
Nodes (21): ClassifiedLap, ComparedLap, ComparedLaps, ComparedZone, Comparison, ComparisonTrace, Conditions, Consistency (+13 more)

### Community 156 - "backend/README.md"
Cohesion: 0.09
Nodes (17): Checks, Frontend, Personas and themes, Run it, The frame, URL parameters, How a replay works, Modes (+9 more)

### Community 157 - "assistant.tsx"
Cohesion: 0.05
Nodes (35): test_every_card_id_has_a_card_line(), Task 3: Assistant card plumbing (both stacks), Batch A — Assistant (do first), Task 2: Trace arguments: nested values and empty values, Task 3: One draft for the docked panel and the full-page assistant, AiAnswer, AiExamples, CardId (+27 more)

### Community 158 - "circuit_profile"
Cohesion: 0.28
Nodes (7): circuit_profile(), full_throttle_stretches(), speed_class(), test_a_full_throttle_run_needs_300_m(), test_speed_classes_follow_the_bands(), test_straights_say_which_corner_they_follow_and_zones_without_a_minimum_are_skipped(), test_zones_without_turn_labels_keep_their_zone_names()

### Community 159 - "gemini.ts"
Cohesion: 0.31
Nodes (7): env(), failure(), FORWARDED_HEADERS, GET(), POST(), relay(), sameSecret()

### Community 160 - "ToolEnv"
Cohesion: 0.29
Nodes (7): require_lap(), ToolEnv, _after(), AnomalyArgs, RaceEventArgs, run_anomalies(), run_race_event()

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
Cohesion: 0.11
Nodes (26): ReplayStatus, RunStatus, Header(), ICON, Moon(), PERSONAS, Sun(), IconName (+18 more)

### Community 165 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, framework, functions, api/gemini.ts, regions, rewrites, $schema

### Community 166 - "tests/conftest.py"
Cohesion: 0.27
Nodes (5): database_url(), kafka_bootstrap(), kafka_topics(), pool(), _required_env()

### Community 167 - "passwords.py"
Cohesion: 0.24
Nodes (5): hash_password(), main(), test_admin_access_is_unavailable_when_it_is_not_configured(), test_a_password_verifies_against_its_hash_and_nothing_else(), test_the_hash_command_prints_a_hash_of_the_password()

### Community 168 - "urlState.test.tsx"
Cohesion: 0.24
Nodes (3): UrlState, Harness(), renderAt()

### Community 169 - "AdminPage.test.tsx"
Cohesion: 0.27
Nodes (5): answer(), apiError(), baseRoutes, json(), queued()

### Community 170 - "Handoff: Phase 8 after the AI assistant slice"
Cohesion: 0.33
Nodes (5): Deploying feedback round 1, Handoff: live demo redesign, Parts A–D done (the redesign is complete), Hard rules (owner), How to run things, Production (live since 2026-12-01)

### Community 171 - "circuit.py"
Cohesion: 0.39
Nodes (5): BenchmarkArgs, ProfileArgs, _rank(), run_benchmark(), run_profile()

### Community 172 - "test_events.py"
Cohesion: 0.10
Nodes (24): build_event(), canonical_json(), Envelope, EventType, make_event_id(), build(), test_car_data_event_carries_the_record_and_its_keys(), test_event_id_changes_when_a_value_changes() (+16 more)

### Community 173 - "repositories/producer.py"
Cohesion: 0.36
Nodes (3): get_command(), insert_command(), producer_alive()

### Community 174 - "Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan"
Cohesion: 0.20
Nodes (9): After all tasks (controller), Batch B — Error and loading states a visitor can hit, Batch C — Cleanup (do last; drop if time runs short), Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan, Review Focus, Task 5: Compare and Replay control stop waiting forever on a failed request, Task 6: Anomaly filters: a stale driver stays visible; the lap filter waits for typing to stop, Task 7: Pace rank tie-break and dead code (+1 more)

### Community 178 - "Frontend Design"
Cohesion: 0.29
Nodes (6): Design principles, Frontend Design, Ground your designs in the subject matter, More on writing in design, Process: plan, review against the brief, build, critique, Restraint and self-critique

### Community 179 - "ComparePage.tsx"
Cohesion: 0.10
Nodes (22): Driver, SessionResult, named(), RivalriesList(), CompareButton(), surnameOf(), VsCards(), VsProps (+14 more)

### Community 180 - "test_control_plane.py"
Cohesion: 0.23
Nodes (8): CommandQueue, command_row(), insert_command(), test_a_command_locked_by_another_worker_is_skipped(), test_a_crashing_handler_marks_the_command_failed_and_the_queue_moves_on(), test_a_rejection_keeps_its_reason(), test_oldest_pending_command_is_handled_first_and_its_result_recorded(), test_stale_commands_expire_and_are_never_executed()

### Community 181 - "Backend"
Cohesion: 0.22
Nodes (9): Admin access (spec §14), AI assistant (spec §11), Analytics (spec §9), Backend, `GET /health`, Processes, Settings, Tests (+1 more)

### Community 182 - "build_context"
Cohesion: 0.29
Nodes (5): build_context(), _display_name(), cut_env(), env(), test_anomalies_stop_at_the_cut()

### Community 183 - "Live Demo Redesign Implementation Plan"
Cohesion: 0.12
Nodes (15): Global Constraints, How this plan is run, Live Demo Redesign Implementation Plan, Part C — Live mode frontend (spec §7.4 "State" and "Dashboard"), Part D — Compare redesign (spec §7.6), Review Focus, Session prompts (give the user the next one at the end of each Part), Task C1: `useView` and the switch (+7 more)

### Community 184 - "AiContext"
Cohesion: 0.17
Nodes (11): AiContext, context_block(), _viewing(), test_the_context_names_the_session_roster_periods_and_limitations(), test_the_context_says_which_page_and_lap_the_user_is_looking_at(), Part B — Live mode backend (spec §7.4 "Assistant (backend)" and the `up_to_lap` endpoints), Task B1: `cut_session` helper, Task B3: Cut AI context and tool enforcement (+3 more)

### Community 185 - "resolve_driver"
Cohesion: 0.19
Nodes (8): DriverRefError, _norm(), resolve_driver(), RosterEntry, any_of(), test_an_ambiguous_reference_asks_rather_than_guesses(), test_numbers_acronyms_and_names_resolve(), test_unknown_references_say_so()

### Community 186 - "rivalries.ts"
Cohesion: 0.24
Nodes (11): pairTeammates(), splitName(), Car, finishers(), gap(), key(), rivalries(), Rivalry (+3 more)

### Community 187 - "Global constraints"
Cohesion: 0.50
Nodes (3): Global constraints, Phase 8 remaining pages: implementation plan, Review focus

### Community 189 - "producer/app/main.py"
Cohesion: 0.11
Nodes (7): Command, Settings, JsonFormatter, main(), StartArgs, effective_speed(), test_requested_speed_is_clamped_to_the_publish_cap()

### Community 191 - "replay.py"
Cohesion: 0.33
Nodes (3): _age(), replay_status(), ReplayStatus

### Community 192 - "Part A — Frame (spec §7.1–§7.3, §7.5)"
Cohesion: 0.29
Nodes (7): Part A — Frame (spec §7.1–§7.3, §7.5), Task A1: Nav metadata, logo and sidebar, Task A2: AppShell three columns, top bar, status chip, bento `Cell`, Task A4: Race clock, Task A5: Full-height assistant, Gemini notice removed, Task A6: Page spans and the Driver page picker, Task A7: Part A close-out

### Community 194 - "lap_numbers"
Cohesion: 0.33
Nodes (4): lap_numbers(), test_bad_calls_become_error_results_not_exceptions(), test_channel_tools_report_their_channel_for_both_drivers(), test_no_tool_returns_a_lap_after_the_cut()

## Knowledge Gaps
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Done` connect `view.ts` to `Sidebar.tsx`, `Card`, `Handoff: Phase 8 after the AI assistant slice`, `useCut`, `test_ai_context.py`, `GapChart.tsx`, `assistant.tsx`, `raceNumbers.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `useDashboard()` (e.g. with `Task 10: Overview, slice-1 form (running order, speed trace at the lap, pipeline status)` and `Task 9: The shell (header, race strip, lap slider, race moment)`) actually correct?**
  _`useDashboard()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `cut_ai_context()` connect `test_ai_context.py` to `context.py`, `view.ts`, `test_ai_tools.py`, `test_laps.py`, `build_context`, `AiContext`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `ErrorState()` (e.g. with `Global Constraints` and `Task 4: One retry rule for every ErrorState; KpiCard shows what it has`) actually correct?**
  _`ErrorState()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Why does `Global Constraints` connect `context.py` to `client.ts`, `load_context`, `Phase 8 Feedback Round 1 (deferred minors a first-time visitor would notice) Implementation Plan`, `Card`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._