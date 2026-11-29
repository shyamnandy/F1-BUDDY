"""OpenF1 HTTP client: client-side rate limiting, bounded retries, live-session lock-out (spec §5)."""

from __future__ import annotations

import logging
import random
import time
from typing import Any, Callable

import httpx

log = logging.getLogger(__name__)


class SourceUnavailable(Exception):
    """OpenF1 refused access (401/403), e.g. while a live F1 session is running. Pause and retry later."""


class FetchFailed(Exception):
    """A request still failed after the last retry, or failed in a way retrying can't fix."""


class RateLimiter:
    """Keeps requests below OpenF1's free limits (3/s and 30/min) with a margin: 2/s and 25/min."""

    def __init__(self, per_second: int = 2, per_minute: int = 25,
                 clock: Callable[[], float] = time.monotonic, sleep: Callable[[float], None] = time.sleep) -> None:
        self.min_gap = 1.0 / per_second
        self.per_minute = per_minute
        self.clock = clock
        self.sleep = sleep
        self.sent: list[float] = []

    def acquire(self) -> None:
        while True:
            now = self.clock()
            self.sent = [t for t in self.sent if now - t < 60]
            if len(self.sent) >= self.per_minute:
                self.sleep(60 - (now - self.sent[0]))
                continue
            if self.sent and now - self.sent[-1] < self.min_gap:
                self.sleep(self.min_gap - (now - self.sent[-1]))
                continue
            self.sent.append(now)
            return


class OpenF1Client:
    def __init__(self, base_url: str, *, http: httpx.Client | None = None, limiter: RateLimiter | None = None,
                 clock: Callable[[], float] = time.monotonic, sleep: Callable[[float], None] = time.sleep,
                 jitter: Callable[[], float] = random.random, max_attempts: int = 5) -> None:
        self.base_url = base_url if base_url.endswith("/") else base_url + "/"
        self.http = http or httpx.Client(timeout=httpx.Timeout(30.0, connect=10.0),
                                         headers={"User-Agent": "f1-telemetry-producer/1.0"})
        self.limiter = limiter or RateLimiter(clock=clock, sleep=sleep)
        self.sleep = sleep
        self.jitter = jitter
        self.max_attempts = max_attempts

    def get(self, endpoint: str, *filters: str) -> list[dict[str, Any]]:
        """GET `endpoint` with filters such as "session_key=11377" or "date>=2026-09-26T11:00:00"."""
        url = self.base_url + endpoint + ("?" + "&".join(filters) if filters else "")
        problem = "no attempt made"
        for attempt in range(1, self.max_attempts + 1):
            self.limiter.acquire()
            retry_after = None
            try:
                response = self.http.get(url)
            except httpx.TransportError as error:  # includes timeouts
                problem = f"{type(error).__name__}: {error}"
            else:
                status = response.status_code
                if status == 200:
                    return response.json()
                if status == 404:
                    return []  # OpenF1's "No results found."
                if status in (401, 403):
                    raise SourceUnavailable(f"OpenF1 returned {status}: {_detail(response)}")
                if status != 429 and status < 500:
                    raise FetchFailed(f"OpenF1 returned {status} for {endpoint}: {_detail(response)}")
                problem = f"HTTP {status}"
                retry_after = response.headers.get("Retry-After")
            if attempt < self.max_attempts:
                delay = _seconds(retry_after) if _seconds(retry_after) is not None else min(60.0, 2.0**attempt) + self.jitter()
                log.warning("OpenF1 %s failed (%s); retry %d in %.1fs", endpoint, problem, attempt, delay)
                self.sleep(delay)
        raise FetchFailed(f"OpenF1 {endpoint} failed after {self.max_attempts} attempts ({problem})")


def _seconds(value: str | None) -> float | None:
    try:
        return float(value) if value is not None else None
    except ValueError:
        return None  # an HTTP-date Retry-After: fall back to backoff


def _detail(response: httpx.Response) -> str:
    try:
        return str(response.json().get("detail", response.text))[:300]
    except ValueError:
        return response.text[:300]
