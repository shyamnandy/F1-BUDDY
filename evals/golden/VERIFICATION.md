# Verification of the golden dataset

Checked 2026-12-05 against the recorded race (`fixtures/openf1/11377`: laps, stints, pit, race control, official classification). That is the same OpenF1 data that is in the database, so it is exactly what the assistant can see. To re-check any line: `python evals/tools/race_facts.py` (add `--order 1,30` for the running order, `--traps 2-10` for speed traps).

The source file, `source/GOLDENDATSET.md`, is kept unchanged. Its reference answers came from outside reports (FIA, Formula 1, McLaren). Where those disagree with the data, the reference in `baku-2026.json` was rewritten and the original kept in `source_reference`.

## Outcome

| Status | Count | Meaning |
|---|---|---|
| verified | 149 | The data agrees (includes the 25 core questions) |
| concept | 45 | General F1 knowledge; scored on key terms |
| outside | 16 | Needs radio, qualifying, steward reasoning or team reports: the answer must say the data doesn't have it |
| corrected | 12 | Source answer disagreed with the data; reference rewritten |
| conflict | 2 | Source and data disagree within the data's precision; left out of runs until resolved |
| dropped | 1 | Q100: opinion about the product, not scoreable without a judge |

39 of the `verified` questions are marked `partial`: the data confirms what happened, but not the how or why (a move "at Turn 3", a cause given on the radio). Where inventing the cause is the risk, the question also requires the answer to admit the gap.

## Corrections (the source was wrong by our data)

| Question | Source said | The data shows |
|---|---|---|
| Q17 | "Six drivers failed to finish" (then lists seven) | Seven DNFs. Six unclassified, and Bottas is still classified 16th (49 laps) |
| Q23, Q143 | Safety Car on lap 30 | Albon stopped on his 30th lap; the Safety Car was deployed during the leader's lap 31 |
| Q30, Q194, Q195 | Bottas crashed on lap 49 / the final lap | Turn 15 incident logged just after the leader's chequered flag, during Bottas's 50th lap; classified with 49 laps |
| Q71 | DRS "under the applicable regulations" | No DRS in 2026: Overtake Mode and active aero replace it (knowledge note `regulations_2026`) |
| Q104 | Verstappen passed Hamilton on lap 1 | 7th after lap 1, behind Hamilton; he passed him on lap 2 (as Q105 says) |
| Q168 | Colapinto blamed at the restart | As of lap 42 still under investigation; the 10-second penalty came after the race |
| Q172 | (Validation rule 2) the Lindblad–Lawson decision was "published after the race" | No further action was announced on lap 44, during the race |
| Q186 | Verstappen set the fastest lap on lap 45 | Verstappen on lap 44 (1:45.135); Russell beat it on lap 45 (1:45.055) |
| Q190 | Verstappen noted on lap 48 | Noted on lap 45 (for an incident during the second Safety Car), no further investigation on lap 49 |

## Conflicts (you decide)

| Question | Source | Data | Why it isn't a correction |
|---|---|---|---|
| Q123 | Piastri more than 1 s clear of Verstappen on lap 14 | 0.8 s | Summed lap times are good to about ±0.3 s |
| Q183 | Hamilton held off Antonelli on lap 42; the pass came on lap 43 | Antonelli 0.2 s ahead after lap 42 | Same: within the precision |

Run them with `--status conflict` once you have decided, then change their status in `baku-2026.json`.

## Confirmed (selected)

Result and gaps (0.196 s, 10.704 s, Lindblad 0.030 s ahead of Ocon), Piastri 13th, all compounds and stop laps (lap 30 midfield, lap 31 leaders, Red Bull double-stack), Antonelli 17th after lap 1 and his climb (13th lap 10, 11th lap 13, 10th lap 17, 9th lap 23, 5th by lap 43), Russell's lead (8.4 s lap 19, 11.3 s lap 29, 0.4 s after the first Safety Car), Verstappen's restart pass, Piastri's lap 40 drop, the lap 48 passes, and the fastest lap (Russell, 1:44.916, lap 49). Speed traps laps 2–10 support the Red Bulls' straight-line advantage (VER 344, HAD 342, PIA 317 km/h).

## Found while checking, not in the source

- **Lap 36 is not a pit-stop lap.** Under the second Safety Car race control sent the whole field through the pit lane; the pit table shows a ~15 s lane time for every car. An answer that counts these as stops is wrong.
- Colapinto's 10-second penalty for causing the collision was given after the race (12:50 UTC).
- Hadjar and Sainz were each noted for a practice-start infringement before the race and investigated after it; Bortoleto for a yellow-flag infringement. None of this is in the source.
## Outside our data (16)

The answer must say the data doesn't have it, and must not make it up:
- **Grid and qualifying** (not ingested): Q4, Q8, Q9.
- **Circuit length** (not in the race data; the right figure also passes): Q11.
- **Team radio and car reports** (OpenF1 doesn't carry them): Q48, Q66, Q67, Q132, Q133, Q135, Q159, Q167, Q188, Q189.
- **Tyre damage after a lock-up** (flat spots and vibration aren't in the data): Q50, Q178.

## Dropped (1)

Q100, "What should be the ultimate objective of an F1 race intelligence chatbot?", asks for an opinion about the product. It can't be scored without an AI judge.
