"""Print the facts the golden dataset was checked against, from the recorded race (fixtures/openf1/11377, the same
OpenF1 data as the database). Standard library only; no database, no network, no quota.

    python evals/tools/race_facts.py                  result, stints, pit stops, race control, fastest lap
    python evals/tools/race_facts.py --order 1,10,30  running order and gaps at the end of those laps
    python evals/tools/race_facts.py --traps 2-10     speed-trap top speeds over a lap range

The running order is from summed lap times, as the assistant's running-order tool works it out: good to about
±0.3 s, so a pass decided by less than that can't be placed on a lap with confidence (verification notes §12)."""

from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "fixtures" / "openf1" / "11377"


def load(name: str) -> list[dict]:
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--order", help="laps, comma-separated")
    parser.add_argument("--traps", help="lap range such as 2-10")
    args = parser.parse_args()

    acronym = {d["driver_number"]: d["name_acronym"] for d in load("drivers")}
    laps = load("laps")
    by_driver: dict[int, dict[int, dict]] = defaultdict(dict)
    for lap in laps:
        by_driver[lap["driver_number"]][lap["lap_number"]] = lap

    if args.order:
        elapsed: dict[int, dict[int, float]] = defaultdict(dict)
        for number, own in by_driver.items():
            total = 0.0
            for n in sorted(own):
                if own[n]["lap_duration"] is None:
                    break
                total += own[n]["lap_duration"]
                elapsed[n][number] = total
        for n in (int(x) for x in args.order.split(",")):
            order = sorted(elapsed[n].items(), key=lambda kv: kv[1])
            lead = order[0][1]
            print(f"lap {n:2}: " + "  ".join(f"{i}.{acronym[d]}" + ("" if i == 1 else f"+{t - lead:.1f}")
                                           for i, (d, t) in enumerate(order, start=1)))
        return 0

    if args.traps:
        first, last = (int(x) for x in args.traps.split("-"))
        rows = []
        for number, own in by_driver.items():
            speeds = [own[n]["st_speed"] for n in range(first, last + 1) if own.get(n) and own[n].get("st_speed")]
            if speeds:
                rows.append((max(speeds), sorted(speeds)[len(speeds) // 2], acronym[number]))
        for top, median, who in sorted(rows, reverse=True):
            print(f"{who}  top {top} km/h  median {median} km/h")
        return 0

    print("CLASSIFICATION (session_result)")
    for r in sorted(load("session_result"), key=lambda r: (r["position"] is None, r["position"] or 99)):
        gap = r["gap_to_leader"]
        print(f"  {r['position'] or '-':>2} {acronym[r['driver_number']]}  laps {r['number_of_laps']:2}  "
              f"pts {r['points']:>4}  {'DNF ' if r['dnf'] else ''}{'' if gap in (None, 0) else f'+{gap}'}")
    print("\nSTINTS")
    stints: dict[str, list[str]] = defaultdict(list)
    for s in sorted(load("stints"), key=lambda s: (s["driver_number"], s["stint_number"])):
        stints[acronym[s["driver_number"]]].append(
            f"{s['compound']} {s['lap_start']}-{s['lap_end']} (age {s['tyre_age_at_start']})")
    for who, parts in sorted(stints.items()):
        print(f"  {who}: " + ", ".join(parts))
    print("\nPIT LANE (lap 36 under the second Safety Car is the field driving through the pit lane, not stops)")
    for p in sorted(load("pit"), key=lambda p: p["date"]):
        print(f"  lap {p['lap_number']:2} {acronym[p['driver_number']]}  lane {p['lane_duration']} s  "
              f"stop {p['stop_duration']} s")
    print("\nRACE CONTROL (Safety Car, incidents, stewards, track-limit deletions)")
    for m in sorted(load("race_control"), key=lambda m: m["date"]):
        if m["category"] == "SafetyCar" or (m["category"] == "Other" and m["message"]
                                            and not m["message"].startswith(("PIT EXIT", "RISK OF RAIN"))):
            print(f"  {m['date'][11:19]} UTC  lap {m['lap_number']:2}  {m['message']}")
    best = min((lap["lap_duration"], lap["lap_number"], acronym[lap["driver_number"]]) for lap in laps
               if lap["lap_duration"])
    print(f"\nFASTEST LAP: {best[2]} {best[0]} s on lap {best[1]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
