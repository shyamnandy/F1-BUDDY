"""Session windows and what the fetcher asks OpenF1 for (spec §5)."""

from datetime import datetime, timezone

from app.fetcher import Fetcher, session_windows

UTC = timezone.utc


def at(hh, mm, ss=0, us=0):
    return datetime(2026, 9, 26, hh, mm, ss, us, tzinfo=UTC)


def test_windows_cover_the_whole_session_without_gaps_or_overlaps():
    windows = session_windows(at(11, 0), at(13, 0), 300)

    assert len(windows) == 24
    assert windows[0][0] == at(11, 0)
    assert windows[-1][1] == at(13, 0)
    assert all(left[1] == right[0] for left, right in zip(windows, windows[1:]))


def test_last_window_is_cut_at_the_session_end():
    assert session_windows(at(11, 0), at(11, 12), 300) == [
        (at(11, 0), at(11, 5)), (at(11, 5), at(11, 10)), (at(11, 10), at(11, 12))]


def test_a_requested_range_is_kept_inside_the_session():
    assert session_windows(at(11, 0), at(13, 0), 300, since=at(11, 52), until=at(12, 2)) == [
        (at(11, 52), at(11, 57)), (at(11, 57), at(12, 2))]
    # Asking for data from before the session starts (e.g. the previous day) is clipped to the session.
    assert session_windows(at(11, 0), at(13, 0), 300, since=at(9, 0), until=at(11, 7)) == [
        (at(11, 0), at(11, 5)), (at(11, 5), at(11, 7))]


class FakeClient:
    """Stands in for OpenF1Client: records each query and returns canned rows."""

    def __init__(self, rows_by_query=None):
        self.calls = []
        self.rows_by_query = rows_by_query or {}

    def get(self, endpoint, *filters):
        self.calls.append((endpoint, *filters))
        return self.rows_by_query.get((endpoint, *filters), [])


def test_reference_data_is_fetched_for_every_endpoint_of_the_session():
    client = FakeClient()

    data = Fetcher(client).reference(11377)

    assert [call[0] for call in client.calls] == ["sessions", "drivers", "laps", "stints", "pit", "race_control", "weather",
                                                  "session_result"]
    assert all(call[1:] == ("session_key=11377",) for call in client.calls)
    assert set(data) == {"sessions", "drivers", "laps", "stints", "pit", "race_control", "weather", "session_result"}


def test_car_window_asks_per_driver_inside_the_window_and_merges_by_time():
    start, end = at(11, 52, 25, 352000), at(11, 57, 25, 352000)
    window = ("date>=2026-09-26T11:52:25.352000", "date<2026-09-26T11:57:25.352000")
    rows = {
        ("car_data", "session_key=11377", "driver_number=3", *window): [
            {"driver_number": 3, "date": "2026-09-26T11:52:25.372000+00:00"},
            {"driver_number": 3, "date": "2026-09-26T11:52:26+00:00"}],
        ("car_data", "session_key=11377", "driver_number=63", *window): [
            {"driver_number": 63, "date": "2026-09-26T11:52:25.612000+00:00"}],
    }
    client = FakeClient(rows)

    merged = Fetcher(client).car_window(11377, [3, 63], start, end)

    assert client.calls == [("car_data", "session_key=11377", "driver_number=3", *window),
                            ("car_data", "session_key=11377", "driver_number=63", *window)]
    assert [(r["driver_number"], r["date"]) for r in merged] == [
        (3, "2026-09-26T11:52:25.372000+00:00"), (63, "2026-09-26T11:52:25.612000+00:00"),
        (3, "2026-09-26T11:52:26+00:00")]
