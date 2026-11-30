---
title: What this data can and cannot show
season: 2026
last_reviewed: 2026-11-30
sources:
  - Project specification §21, known data limitations
  - Verification notes for the 2026 Azerbaijan Grand Prix data (docs/verification-notes.md, §3 and §10)
  - OpenF1 documentation (openf1.org)
---
**Sampling.** Car data arrives at under four samples a second, so at high speed one sample covers a long stretch of track. Braking points and positions are resolvable only to that spacing; each tool result states the resolution it used (resolution_m). Differences smaller than that are not meaningful.

**Brake.** On or off only. There is no brake pressure, so "braking harder" or trail braking cannot be measured. The reading can occasionally stay off through a real stop.

**Gear.** The gear reading can lag the real downshifts under braking, so RPM against gear is unreliable there.

**Distance.** Lap distance comes from integrating speed, not from GPS, and is rescaled per lap. It is approximate, and near the start of a lap the lap-start time itself is uncertain by a fraction of a second.

**Fuel.** No fuel-load data. Cars get lighter and faster through a race, which mixes with tyre degradation in any pace trend.

**Not in the data.** Traffic and dirty air, car damage, setup changes, energy deployment (Boost, Overtake Mode, recharge), driver instructions and team radio. A pattern can be described; its cause usually cannot be confirmed.

**Tyres.** Compound and age come from stint data, which can be missing for some laps.

**Lap boundaries.** Lap times come from timing data and telemetry from a separate feed, so where a lap starts in the telemetry is approximate to about one sample.

**Source.** OpenF1 is an unofficial source and can contain gaps or errors. Placeholder values (for example brake or throttle readings outside their real range) are treated as missing, never as real values. The DRS channel is empty for 2026.

**Replay.** Everything here is historical data replayed through the pipeline, not live timing.

**Turn numbers.** Turn labels come from third-party circuit data matched to braking zones; a zone without a confident match is called "Zone N". Never name a turn the tools did not return.
