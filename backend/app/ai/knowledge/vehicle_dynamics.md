---
title: How throttle, brake, speed, gear and RPM relate
season: 2026
last_reviewed: 2026-11-30
sources:
  - Formula 1 technical explainers and glossary (formula1.com)
  - FIA Formula 1 Technical Regulations, 2026 season (fia.com)
  - Car telemetry of the 2026 Azerbaijan Grand Prix race, as checked for this project (verification notes §3.7a)
---
**The channels together.**
- Within one gear, RPM rises and falls with speed. An upshift drops RPM; a downshift raises it.
- Under braking, speed falls fast and the driver changes down through the gears. In OpenF1 data the gear reading can lag the real downshifts, and the brake reading can occasionally stay off through a real stop, so RPM against gear means little under braking.
- Braking point: where the brake goes on before a corner. Minimum speed: the slowest point of the corner. Throttle pick-up: how soon after the minimum the driver is back to full throttle.
- The brake channel is on or off only; it cannot show how hard a driver brakes or trail braking.

**Corner exit and traction.** Partial throttle after the apex usually means the driver is limited by grip: the rear tyres would spin with full power. A later or more gradual pick-up can come from worn or cold tyres, a mistake, a car in front, or a deliberate choice to protect the tyres.

**Lifting off.** A lift on a straight with no braking can be a moment of oversteer being caught, avoiding another car, or *lift and coast*: lifting before the braking point to save energy, fuel or brakes. In 2026, lifting off also recharges the battery.

**Drag, slipstream and dirty air.** Following closely on a straight reduces drag (slipstream), so top speed rises. In corners the same car loses downforce in the turbulent air behind the car ahead, so its minimum speeds and exits can suffer.

**Deceleration without the brake.** Off the throttle, the car slows from drag and from energy recovery. Hard braking slows it much faster.

**2026 energy effects.** Speed can stop rising, or even fall, at the end of a long straight while the driver is still at full throttle ("super clipping"): the power unit is harvesting energy or electrical deployment is tapering. Full throttle therefore does not always mean full power. See the topic on the 2026 regulations.

**What to check alongside.** Whether a pattern repeats on other laps; the car's speed and gear just before; tyre compound and age; a nearby car; a race-control message at that time.
