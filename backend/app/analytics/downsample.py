"""Largest-Triangle-Three-Buckets downsampling (spec §8.4): keep a trace's visual shape in max_points.

Returns indices, so every channel of a telemetry sample stays together.
"""

from __future__ import annotations

from collections.abc import Sequence


def lttb_indices(xs: Sequence[float], ys: Sequence[float | None], threshold: int) -> list[int]:
    n = len(xs)
    if threshold >= n or threshold < 3:
        return list(range(n))
    # Missing values carry the previous reading forward for the area calculation only.
    filled: list[float] = []
    last = 0.0
    for y in ys:
        last = last if y is None else float(y)
        filled.append(last)

    every = (n - 2) / (threshold - 2)
    selected = [0]
    a = 0
    for i in range(threshold - 2):
        avg_start = int((i + 1) * every) + 1
        avg_end = min(int((i + 2) * every) + 1, n)
        span = range(avg_start, avg_end)
        avg_x = sum(xs[j] for j in span) / len(span)
        avg_y = sum(filled[j] for j in span) / len(span)

        best, best_area = int(i * every) + 1, -1.0
        for j in range(int(i * every) + 1, int((i + 1) * every) + 1):
            area = abs((xs[a] - avg_x) * (filled[j] - filled[a]) - (xs[a] - xs[j]) * (avg_y - filled[a]))
            if area > best_area:
                best, best_area = j, area
        selected.append(best)
        a = best
    selected.append(n - 1)
    return selected
