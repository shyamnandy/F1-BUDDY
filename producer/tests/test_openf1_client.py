"""OpenF1 client: rate limiting, retries, and the live-session lock-out (spec §5)."""

from urllib.parse import unquote

import httpx
import pytest

from app.openf1_client import FetchFailed, OpenF1Client, RateLimiter, SourceUnavailable

# The real body OpenF1 returned on 2026-11-29 during the Qatar GP (verification notes §2).
LIVE_SESSION_401 = {"detail": "Live F1 session in progress. Global API access (including past sessions) is "
                              "restricted to authenticated users until the session ends."}


class FakeTime:
    def __init__(self):
        self.now = 1000.0
        self.sleeps = []

    def clock(self):
        return self.now

    def sleep(self, seconds):
        self.sleeps.append(seconds)
        self.now += seconds


def make_client(*responses, max_attempts=5):
    queue = list(responses)
    requests = []

    def handler(request):
        requests.append(request)
        response = queue.pop(0)
        if isinstance(response, Exception):
            raise response
        return response

    fake = FakeTime()
    client = OpenF1Client("https://api.openf1.org/v1/", http=httpx.Client(transport=httpx.MockTransport(handler)),
                          clock=fake.clock, sleep=fake.sleep, jitter=lambda: 0.0, max_attempts=max_attempts)
    return client, requests, fake


def test_returns_records_and_sends_filters_with_operators():
    client, requests, _ = make_client(httpx.Response(200, json=[{"speed": 323}]))

    rows = client.get("car_data", "session_key=11377", "driver_number=3",
                      "date>=2026-09-26T11:52:25.352000", "date<2026-09-26T11:57:25.352000")

    assert rows == [{"speed": 323}]
    assert requests[0].url.path == "/v1/car_data"
    assert unquote(requests[0].url.query.decode()) == (
        "session_key=11377&driver_number=3&date>=2026-09-26T11:52:25.352000&date<2026-09-26T11:57:25.352000")


def test_404_means_no_results():
    client, _, _ = make_client(httpx.Response(404, json={"detail": "No results found."}))
    assert client.get("pit", "session_key=11377") == []


def test_429_is_retried_after_the_retry_after_delay():
    client, requests, fake = make_client(httpx.Response(429, headers={"Retry-After": "7"}), httpx.Response(200, json=[]))

    assert client.get("laps", "session_key=11377") == []
    assert len(requests) == 2
    assert fake.sleeps == [7.0]


def test_server_errors_and_timeouts_are_retried_with_growing_backoff():
    client, requests, fake = make_client(httpx.Response(500), httpx.ReadTimeout("slow"), httpx.Response(200, json=[]))

    assert client.get("laps", "session_key=11377") == []
    assert len(requests) == 3
    assert fake.sleeps == [2.0, 4.0]


def test_gives_up_after_the_last_attempt():
    client, requests, _ = make_client(*[httpx.Response(503)] * 3, max_attempts=3)

    with pytest.raises(FetchFailed):
        client.get("laps", "session_key=11377")
    assert len(requests) == 3


@pytest.mark.parametrize("status", [401, 403])
def test_locked_out_source_is_reported_at_once_without_retrying(status):
    client, requests, _ = make_client(httpx.Response(status, json=LIVE_SESSION_401))

    with pytest.raises(SourceUnavailable, match="Live F1 session in progress"):
        client.get("sessions", "session_key=11377")
    assert len(requests) == 1


def test_other_client_errors_fail_without_retrying():
    client, requests, _ = make_client(httpx.Response(422, json={"detail": "bad filter"}))

    with pytest.raises(FetchFailed):
        client.get("laps", "lap_number=abc")
    assert len(requests) == 1


def test_limiter_spaces_requests_at_two_per_second():
    fake = FakeTime()
    limiter = RateLimiter(per_second=2, per_minute=25, clock=fake.clock, sleep=fake.sleep)

    for _ in range(3):
        limiter.acquire()
    assert fake.sleeps == [0.5, 0.5]


def test_limiter_holds_the_26th_request_until_a_minute_after_the_first():
    fake = FakeTime()
    limiter = RateLimiter(per_second=2, per_minute=25, clock=fake.clock, sleep=fake.sleep)
    start = fake.now

    for _ in range(25):
        limiter.acquire()
    limiter.acquire()

    assert fake.now - start >= 60.0
