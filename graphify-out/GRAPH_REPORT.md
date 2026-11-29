# Graph Report - F1-BUDDY  (2026-11-29)

## Corpus Check
- 25 files · ~188,755 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 2)

## Summary
- 275 nodes · 283 edges · 17 communities (13 shown, 4 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3ad6e993`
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
- manifest.json
- 11. AI Race Engineer assistant
- Apple HIG UI Pattern Examples
- 9. Analytics engine (deterministic Python, numpy)
- 6. Kafka
- CLAUDE.md
- .claude/CLAUDE.md
- openf1/README.md

## God Nodes (most connected - your core abstractions)
1. `MASTER PROJECT EXECUTION PROMPT — v2` - 24 edges
2. `Apple HIG Design Reference Guide` - 12 edges
3. `Apple HIG Designer` - 11 edges
4. `files` - 10 edges
5. `Component Patterns` - 10 edges
6. `11. AI Race Engineer assistant` - 10 edges
7. `3. OpenF1 data on the MVP session: what the code must handle` - 10 edges
8. `fetch()` - 9 edges
9. `9. Analytics engine (deterministic Python, numpy)` - 9 edges
10. `6. Kafka` - 8 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (17 total, 4 thin omitted)

### Community 0 - "Apple HIG Designer"
Cohesion: 0.05
Nodes (38): Accessibility Requirements, Additional Resources, Alerts, Animation Guidelines, Apple HIG Designer, Best Practices Checklist, Border Radius (Concentric Design), Buttons (+30 more)

### Community 1 - "MASTER PROJECT EXECUTION PROMPT — v2"
Cohesion: 0.06
Nodes (32): 0. Ground rules, 10. Anomaly detection, 12. Backend API, 13. Frontend, 14. Security, reliability, observability, 15. Local development and CI, 16. Cloud deployment ($0, no payment card), 17. Testing requirements (+24 more)

### Community 2 - "record_fixtures.py"
Cohesion: 0.11
Nodes (8): fetch(), lap_window(), main(), parse_date(), query_time(), RateLimiter, SourceUnavailable, write_json()

### Community 3 - "Apple HIG Design Reference Guide"
Cohesion: 0.07
Nodes (29): Alert Dialog, Apple HIG Design Reference Guide, Bottom Sheet, Complete Component Examples, Content Section with Cards, Data Display Patterns, Data Table, Empty State (+21 more)

### Community 4 - "files"
Cohesion: 0.07
Nodes (28): query, rows, query, rows, query, rows, files, car_data_3.json (+20 more)

### Community 5 - "apple-hig-designer/README.md"
Cohesion: 0.08
Nodes (22): 📸 Basic effect demonstration:, 🚀 使用方法, 🎨 功能特性, 📚 参考资源, 📸 基础效果展示：, 📦 安装方法, 📁 文件结构, 方法一：用户级安装（推荐） (+14 more)

### Community 6 - "components.jsx"
Cohesion: 0.10
Nodes (7): Button, Card(), Input, List(), Modal(), Spinner(), Textarea

### Community 7 - "3. OpenF1 data on the MVP session: what the code must handle"
Cohesion: 0.11
Nodes (17): 1. MVP session: 2026 Azerbaijan Grand Prix, race, 2. External facts re-checked, 3.1 Fields per endpoint, 3.2 `car_data` sampling, 3.3 Values and ranges, 3.4 Laps, 3.5 Stints, 3.6 Pit (+9 more)

### Community 8 - "manifest.json"
Cohesion: 0.18
Nodes (10): car_data, drivers, laps, window_end_exclusive, window_start, fetched_at, regenerate, session (+2 more)

### Community 9 - "11. AI Race Engineer assistant"
Cohesion: 0.20
Nodes (10): 11.1 Surface, 11.2 Request settings, 11.3 Context, 11.4 Tools, 11.5 System prompt rules, 11.6 Response contract, 11.7 Grounding check, 11.8 Quota and abuse controls (+2 more)

### Community 10 - "Apple HIG UI Pattern Examples"
Cohesion: 0.22
Nodes (6): Apple HIG UI Pattern Examples, Complete Login Page, Dashboard Layout, Pricing Table, Product Card Grid, Table of Contents

### Community 11 - "9. Analytics engine (deterministic Python, numpy)"
Cohesion: 0.22
Nodes (9): 9.1 Lap segmentation, 9.2 Race periods, 9.3 Clean-lap filter, 9.4 Distance alignment (where time is lost), 9.5 Metrics (with units), 9.6 Driver comparison, 9.7 Race-event analysis, 9.8 Tests (+1 more)

### Community 12 - "6. Kafka"
Cohesion: 0.25
Nodes (8): 6.1 Topics (3 of Aiven's 5), 6.2 Event envelope (schema version 1, compact JSON), 6.3 Producer delivery, 6.4 Consumer processing, 6.5 Delivery semantics, 6.6 Security and environments, 6.7 Aiven idle power-off (runbook), 6. Kafka

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Apple HIG Designer` connect `Apple HIG Designer` to `Apple HIG UI Pattern Examples`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `Apple HIG Designer` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
- **Why does `Apple HIG Design Reference Guide` connect `Apple HIG Design Reference Guide` to `Apple HIG UI Pattern Examples`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `MASTER PROJECT EXECUTION PROMPT — v2` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._
- **Why does `MASTER PROJECT EXECUTION PROMPT — v2` connect `MASTER PROJECT EXECUTION PROMPT — v2` to `11. AI Race Engineer assistant`, `9. Analytics engine (deterministic Python, numpy)`, `6. Kafka`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `record_fixtures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.10574712643678161 - nodes in this community are weakly interconnected._
- **Should `Apple HIG Design Reference Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._