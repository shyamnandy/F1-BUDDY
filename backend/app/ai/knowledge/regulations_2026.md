---
title: 2026 regulations that change how the data reads
season: 2026
last_reviewed: 2026-11-30
sources:
  - FIA Formula 1 Technical and Sporting Regulations, 2026 season (fia.com)
  - FIA, "Refinements to the 2026 FIA Formula 1 regulations agreed by all stakeholders", 2026-04-20 (fia.com)
  - Formula 1, "The beginner's guide to the 2026 Formula 1 regulations" and "The key terms for Formula 1's new-for-2026 rules" (formula1.com)
---
**Power units.** Still a turbocharged V6 hybrid, but about half the power is now electrical and half from the combustion engine, which runs on advanced sustainable fuel. The MGU-H (heat recovery) is gone; the MGU-K (kinetic motor-generator) is far more powerful than before. Energy management is now a large part of driving.

**Recharge.** The battery is recharged under braking, on part throttle, when lifting off (lift and coast), and by "super clipping": harvesting near the end of a straight while the driver is still at full throttle. Most of it is automatic, set by engine maps; lift-off recharge is the one the driver controls directly. In April 2026 the FIA refined the energy limits to reduce harvesting and super clipping; the amounts vary by circuit.

**Boost.** A button that deploys extra electrical power anywhere on the lap, if the battery has charge, to attack or defend.

**Overtake Mode.** Replaces DRS as the overtaking aid. A driver within one second of the car ahead at the detection point (usually near the last corner) gets extra electrical energy to use on the next lap.

**Active aerodynamics.** Front and rear wing flaps move. *Straight Mode* opens them on designated straights to cut drag, available to every driver on every lap. *Corner Mode* closes them for downforce and is the default. Lifting off to recharge can switch the active devices back.

**No DRS.** DRS no longer exists, so OpenF1's DRS channel is empty for 2026 sessions; do not read anything into it.

**Cars.** Smaller, lighter and with narrower tyres than before, with less downforce and less drag.

**What this means for telemetry.**
- Speed can level off or drop at full throttle at the end of a straight (super clipping, deployment tapering), so a lower top speed at full throttle is not necessarily a lift or a problem.
- Lift and coast before braking zones is common and partly about energy, not only tyres or fuel.
- Speed differences on straights can come from different energy deployment, Boost or Overtake Mode, which the data does not show.
- Compare like with like: the same driver's laps, or laps where both drivers were in similar situations.
