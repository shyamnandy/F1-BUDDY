"""Key takeaways as deterministic sentences, each linked to its evidence (Phase 8 slice 2A).

No model writes these: every sentence is a template filled from the official result, the derived order and the
race story, and a line is left out when its data is missing (for instance the winner before OpenF1 publishes the
classification). Fan lines use full names; engineer lines use acronyms and name the numbers.
"""

from __future__ import annotations

from typing import Any

from app.analytics.race_periods import RacePeriod
from app.analytics.race_story import lap_time_text

NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]
PERIOD_NAMES = {"SC": "Safety Car", "VSC": "Virtual Safety Car", "RED": "Red flag"}


def display_name(full_name: str | None, acronym: str | None) -> str:
    """'George RUSSELL' -> 'George Russell'; given names stay as written; no full name -> the acronym."""
    if not full_name or not full_name.strip():
        return acronym or ""
    return " ".join(w.capitalize() if len(w) > 1 and w.isupper() else w for w in full_name.split())


def ordinal(n: int) -> str:
    suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def _count(n: int) -> str:
    return NUMBER_WORDS[n] if n < len(NUMBER_WORDS) else str(n)


def _places(n: int) -> str:
    return "1 place" if n == 1 else f"{n} places"


def _item(id_: str, text: str, kind: str, lap: int | None, drivers: list[int], provenance: str,
          anomaly_id: str | None = None) -> dict[str, Any]:
    return {"id": id_, "text": text, "evidence": {"kind": kind, "lap": lap, "drivers": drivers,
                                                     "anomaly_id": anomaly_id}, "provenance": provenance}


def _short_team(team: str | None) -> str | None:
    return None if not team else team.removesuffix(" F1 Team").strip()


def _classified(results: list[dict]) -> list[dict]:
    return [r for r in results if r.get("position") is not None]


def _place_changes(results: list[dict], lap1_order: list[Any]) -> list[tuple[int, dict, int]]:
    """(places gained after lap 1, result row, lap-1 position) for each classified car in the lap-1 order."""
    start = {row.driver_number: row.position for row in lap1_order}
    return [(start[r["driver_number"]] - r["position"], r, start[r["driver_number"]])
            for r in _classified(results) if r["driver_number"] in start]


def _winner(results: list[dict]) -> tuple[dict, dict, Any] | None:
    first = next((r for r in results if r.get("position") == 1), None)
    second = next((r for r in results if r.get("position") == 2), None)
    if first is None or second is None or second.get("gap_to_leader_s") is None:
        return None
    return first, second, second["gap_to_leader_s"]


def _finish_lap(story: list[dict], results: list[dict]) -> int | None:
    finish = next((m for m in story if m["kind"] == "finish"), None)
    if finish is not None:
        return finish["lap"]
    return results[0].get("laps") if results else None


def _periods_sentence(periods: list[RacePeriod]) -> tuple[str, int] | None:
    groups: dict[str, list[RacePeriod]] = {}
    for p in sorted((p for p in periods if p.start_lap is not None and p.period_type in PERIOD_NAMES),
                    key=lambda p: p.start_lap):
        groups.setdefault(p.period_type, []).append(p)
    if not groups:
        return None
    clauses = []
    for kind, items in groups.items():
        spans = [f"{p.start_lap}–{p.end_lap}" if p.end_lap not in (None, p.start_lap) else str(p.start_lap)
                 for p in items]
        open_ended = items[-1].end_lap is None
        joined = " and ".join(spans) if len(spans) < 3 else ", ".join(spans[:-1]) + f" and {spans[-1]}"
        joined = ("from lap " if open_ended and len(spans) == 1 else "laps " if len(spans) > 1 or "–" in joined
                  else "lap ") + joined
        name = PERIOD_NAMES[kind]
        clauses.append(f"{_count(len(items))} {name} periods, {joined}" if len(items) > 1
                       else f"A {name} period, {joined}")
    verb = "bunched the field" if "SC" in groups else "changed the race"
    text = " and ".join([clauses[0]] + [c[0].lower() + c[1:] for c in clauses[1:]])
    first = min((p for items in groups.values() for p in items), key=lambda p: p.start_lap)
    return f"{text}, {verb}.", first.start_lap


def _closest_teammates(results: list[dict]) -> tuple[dict, dict, float] | None:
    classified = [r for r in _classified(results) if r.get("status") == "Finished"]

    def gap(r: dict) -> float | None:
        return 0.0 if r["position"] == 1 else r.get("gap_to_leader_s")

    best: tuple[float, dict, dict] | None = None
    for i, a in enumerate(classified):
        for b in classified[i + 1:]:
            if not a.get("team_name") or a["team_name"] != b.get("team_name"):
                continue
            ga, gb = gap(a), gap(b)
            if ga is None or gb is None:
                continue
            d = abs(float(gb) - float(ga))
            if best is None or d < best[0]:
                best = (d, a, b)
    return None if best is None else (best[1], best[2], best[0])


def takeaways(persona: str, *, results: list[dict], lap1_order: list[Any], periods: list[RacePeriod],
              story: list[dict], fastest: dict | None, tyre_at_fastest: tuple[str | None, int | None] | None,
              strongest_anomaly: dict | None, summed_gap_s: float | None = None) -> list[dict[str, Any]]:
    """`fastest` is {driver_number, lap, time_s, acronym, full_name}; `strongest_anomaly` is None when detection has
    not run, else {anomaly_id, driver_number, lap_number, explanation} (anomaly_id None: it ran and found none)."""
    items = _engineer(results, lap1_order, story, fastest, tyre_at_fastest, strongest_anomaly, summed_gap_s) \
        if persona == "engineer" else _fan(results, lap1_order, periods, story, fastest)
    return [i for i in items if i is not None]


def _fan(results, lap1_order, periods, story, fastest) -> list[dict[str, Any] | None]:
    items: list[dict[str, Any] | None] = []
    lap = _finish_lap(story, results)

    won = _winner(results)
    if won is not None:
        first, second, gap = won
        items.append(_item(
            "winner", f"{display_name(first.get('full_name'), first.get('acronym'))} won by {float(gap):.3f} s from "
                      f"{display_name(second.get('full_name'), second.get('acronym'))}.", "result", lap,
            [first["driver_number"], second["driver_number"]], "official"))

    gains = [g for g in _place_changes(results, lap1_order) if g[0] > 0]
    if gains:
        gain, r, _ = min(gains, key=lambda g: (-g[0], g[1]["driver_number"]))
        items.append(_item("biggest_gain", f"{display_name(r.get('full_name'), r.get('acronym'))} gained "
                                           f"{_places(gain)} after lap 1 to finish {ordinal(r['position'])}.",
                           "driver", 1, [r["driver_number"]], "derived"))

    sentence = _periods_sentence(periods)
    if sentence is not None:
        items.append(_item("safety_cars", sentence[0], "lap", sentence[1], [], "official"))

    mates = _closest_teammates(results)
    if mates is not None:
        a, b, gap = mates
        items.append(_item("closest_teammates",
                           f"{_short_team(a['team_name'])} teammates {display_name(a.get('full_name'), a.get('acronym'))}"
                           f" and {display_name(b.get('full_name'), b.get('acronym'))} finished {gap:.3f} s apart.",
                           "driver", lap, [a["driver_number"], b["driver_number"]], "official"))

    if fastest is not None:
        items.append(_item("fastest_lap", f"{display_name(fastest.get('full_name'), fastest.get('acronym'))} set the "
                                          f"fastest lap, {lap_time_text(fastest['time_s'])} on lap {fastest['lap']}.",
                           "lap", fastest["lap"], [fastest["driver_number"]], "derived"))

    retired = [m for m in story if m["kind"] == "retirement"]
    if retired:
        n = len(retired)
        text = (f"{_count(n)} cars retired; the first stopped on lap {retired[0]['lap']}." if n > 1
                else f"One car retired; it stopped on lap {retired[0]['lap']}.")
        official = all(m["provenance"] == "official" for m in retired)
        items.append(_item("retirements", text, "lap", retired[0]["lap"], [], "official" if official else "derived"))
    return items


def _engineer(results, lap1_order, story, fastest, tyre_at_fastest, anomaly, summed_gap_s) -> list[dict[str, Any] | None]:
    items: list[dict[str, Any] | None] = []
    lap = _finish_lap(story, results)

    won = _winner(results)
    if won is not None:
        first, second, gap = won
        text = f"Official margin {float(gap):.3f} s"
        if summed_gap_s is not None:
            text += f"; on summed lap times it was {summed_gap_s:.3f} s (timing gaps and penalties differ)"
        items.append(_item("margin", text + ".", "result", lap, [first["driver_number"], second["driver_number"]],
                           "official"))

    if fastest is not None:
        text = f"Fastest lap {lap_time_text(fastest['time_s'])}, {fastest.get('acronym')} on lap {fastest['lap']}"
        compound, age = tyre_at_fastest or (None, None)
        if compound and age is not None:
            text += f", on {age}-lap-old {compound.lower()}s"
        items.append(_item("fastest_lap", text + ".", "lap", fastest["lap"], [fastest["driver_number"]], "derived"))

    losses = [g for g in _place_changes(results, lap1_order) if g[0] < 0]
    if losses:
        change, r, start = min(losses, key=lambda g: (g[0], g[1]["driver_number"]))
        items.append(_item("biggest_loss", f"{r.get('acronym')} lost {_places(-change)} after lap 1 "
                                           f"({ordinal(start)} to {ordinal(r['position'])}).", "driver", 1,
                           [r["driver_number"]], "derived"))

    if anomaly is None:
        items.append(_item("strongest_anomaly", "Anomaly detection hasn't run for this session.", "anomaly", None, [],
                           "derived"))
    elif anomaly.get("anomaly_id") is None:
        items.append(_item("strongest_anomaly", "Anomaly detection found nothing unusual in this session.", "anomaly",
                           None, [], "derived"))
    else:
        drivers = [] if anomaly.get("driver_number") is None else [anomaly["driver_number"]]
        items.append(_item("strongest_anomaly", f"Strongest anomaly: {anomaly['explanation']}", "anomaly",
                           anomaly.get("lap_number"), drivers, "derived", str(anomaly["anomaly_id"])))
    return items
