"""Grounding check (spec §11.7). Every number in an answer must match a value in the tool results or the session
context, within the rounding the answer used (0.4 s matches 0.365 s), or be an identifier: a lap, car, turn,
zone, sector or gear number, a position, or a year from the context. Lap times like 1:47.370 count as seconds,
percentages also match shares (65 % matches 0.652), and signs are ignored ("0.365 s slower" matches +0.365)."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

LAP_TIME = re.compile(r"(?<![\d.:])(\d{1,2}):([0-5]\d(?:\.\d+)?)(?!\d|\.\d)")  # a sentence-ending dot is fine
NUMBER = re.compile(r"(?<![\w.,])([+\-−]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?"
                    r"(st|nd|rd|th)?(\s?%|\s?(?:km/h|kph|rpm|ms|s|m|°C|C|g|laps?)\b)?")
ID_WORDS = re.compile(r"(?:\b(?:laps?|turns?|zones?|cars?|drivers?|sectors?|gears?|no\.|number|corners?|stints?)\s+|"
                      r"\b[LTP]|#)$", re.IGNORECASE)
LIST_JOIN = re.compile(r"^\s*(?:,|and|to|or|-|–|&|\+)?\s*(?:,|and|to|or|-|–|&)?\s*$")


@dataclass
class Number:
    text: str
    value: float
    decimals: int
    unit: str
    identifier: bool


@dataclass
class Grounding:
    verified: bool
    unverified_numbers: list[str] = field(default_factory=list)
    checked: int = 0


def extract_numbers(text: str, years: set[int] | None = None) -> list[Number]:
    found: list[tuple[int, int, Number]] = []
    for m in LAP_TIME.finditer(text):
        seconds = m.group(2)
        decimals = len(seconds.split(".")[1]) if "." in seconds else 0
        found.append((m.start(), m.end(), Number(m.group(0), int(m.group(1)) * 60 + float(seconds), decimals, "s",
                                                 False)))
    blanked = LAP_TIME.sub(lambda m: " " * len(m.group(0)), text)
    previous_end, previous_id = None, False
    for m in NUMBER.finditer(blanked):
        sign, whole, frac, ordinal, unit = m.groups()
        value = float(whole.replace(",", "") + (f".{frac}" if frac else ""))
        if sign in ("-", "−"):
            value = -value
        unit = (unit or "").strip()
        before = blanked[max(0, m.start() - 12):m.start()]
        identifier = bool(ordinal) or bool(ID_WORDS.search(before))
        if not identifier and previous_id and previous_end is not None and not unit:
            identifier = bool(LIST_JOIN.match(blanked[previous_end:m.start()]))  # "laps 28, 29 and 30", "28-30"
        if not identifier and not frac and not unit and years and int(value) in years:
            identifier = True
        number_text = f"{sign}{whole}{'.' + frac if frac else ''}"
        shown = number_text + (unit if unit == "%" else f" {unit}" if unit else "")
        found.append((m.start(), m.end(), Number(shown, value, len(frac or ""), unit, identifier)))
        previous_end, previous_id = m.end(), identifier
    return [n for _, _, n in sorted(found, key=lambda f: f[0])]


def _values(obj: Any, out: list[float]) -> None:
    if isinstance(obj, bool) or obj is None:
        return
    if isinstance(obj, (int, float)):
        out.append(float(obj))
    elif isinstance(obj, str):
        out.extend(n.value for n in extract_numbers(obj))
    elif isinstance(obj, dict):
        for v in obj.values():
            _values(v, out)
    elif isinstance(obj, (list, tuple)):
        for v in obj:
            _values(v, out)


def _matches(n: Number, pool: list[float]) -> bool:
    tolerance = 0.5 * 10 ** -n.decimals + 1e-9
    target = abs(n.value)
    for v in pool:
        if abs(abs(v) - target) <= tolerance:
            return True
        if n.unit == "%" and abs(abs(v) * 100 - target) <= tolerance:
            return True
    return False


def check(answer: str, tool_results: list[Any], context: str = "") -> Grounding:
    pool: list[float] = []
    _values(tool_results, pool)
    _values(context, pool)
    years = {int(y) for y in re.findall(r"\b(?:19|20)\d{2}\b", context)}
    claims = [n for n in extract_numbers(answer, years) if not n.identifier]
    unverified = [n.text for n in claims if not _matches(n, pool)]
    return Grounding(not unverified, unverified, len(claims))
