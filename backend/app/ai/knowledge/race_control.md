---
title: Race control, flags, Safety Car and VSC
season: 2026
last_reviewed: 2026-11-30
sources:
  - FIA Formula 1 Sporting Regulations and International Sporting Code, Appendix H (flags), 2026 (fia.com)
  - Formula 1 glossary: Safety Car, Virtual Safety Car, red flag (formula1.com)
  - OpenF1 race_control data for 2024–2026 races, checked for this project (verification notes §3.7)
---
**Flags.**
- *Green*: the track is clear; racing resumes.
- *Yellow*: danger ahead; slow down, no overtaking. *Double yellow*: slow down significantly and be ready to stop.
- *Red*: the session is suspended; cars go slowly to the pit lane.
- *Blue*: a faster car (usually lapping) is behind; let it pass.
- *Black and white*: a warning for unsporting driving. *Black with an orange disc*: a mechanical problem; the car must pit.
- *Chequered*: the end of the session.

**Safety Car (SC).** Deployed when the track needs work or a car must be recovered. The field queues behind the Safety Car, overtaking is banned, and gaps close up. Laps are slow, so the data looks nothing like racing laps. Pitting under a Safety Car costs less time relative to the field, which is why many cars stop then. "SAFETY CAR IN THIS LAP" means it leaves at the end of that lap and the leader controls the restart. The first green lap after a restart often looks unusual: cars bunched together, cold tyres and brakes, early braking into the first corner.

**Virtual Safety Car (VSC).** Every driver must stay above a minimum time on each section, so positions are frozen and gaps stay roughly the same. Pace drops but less than under a Safety Car.

**Red flag.** The session stops; cars wait in the pit lane, and teams may change tyres. It resumes at "SESSION STARTED", not at "TRACK CLEAR" (which can appear during the stoppage).

**2026 message texts in OpenF1.** "SAFETY CAR DEPLOYED", "SAFETY CAR IN THIS LAP", "VSC DEPLOYED" and "VSC ENDING" (earlier seasons wrote "VIRTUAL SAFETY CAR …"). A period ends at the first track-wide "TRACK CLEAR" after its ending message. Related messages include "ALL CARS THROUGH THE PIT LANE" and "LAPPED CARS MAY NOW OVERTAKE THE SAFETY CAR".

**In this platform.** Laps inside SC, VSC and red-flag periods are not clean laps, so lap-time statistics and anomaly baselines leave them out. Anomalies on the first lap after a period are labelled with that situation.
