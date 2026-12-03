from app.services import race_state_service, session_cache


def test_a_result_is_reused_until_the_row_counts_change_or_the_ttl_passes(monkeypatch):
    session_cache.clear()
    prints, built, now = iter([(1,), (1,), (2,), (2,), (2,)]), [], [0.0]
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: next(prints))
    get = lambda: session_cache.cached("k", None, 7, lambda: built.append(1) or object(), lambda: now[0])[1]
    assert get() is False            # first call builds
    assert get() is True             # same counts: hit
    assert get() is False            # counts changed: rebuilt
    now[0] = session_cache.CACHE_TTL_S + 1
    assert get() is False            # TTL passed: rebuilt
    assert len(built) == 3
    session_cache.clear()


def test_kinds_do_not_share_entries_and_an_unknown_session_is_not_kept(monkeypatch):
    session_cache.clear()
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: (1,))
    assert session_cache.cached("a", None, 7, lambda: "x")[1] is False
    assert session_cache.cached("b", None, 7, lambda: "y") == ("y", False)
    assert session_cache.cached("a", None, 7, lambda: "z") == ("x", True)
    assert session_cache.cached("n", None, 8, lambda: None) == (None, False)
    assert session_cache.cached("n", None, 8, lambda: None) == (None, False)
    session_cache.clear()


def test_pace_is_computed_once_per_unchanged_session(monkeypatch):
    session_cache.clear()
    calls = []
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: (1,))
    monkeypatch.setattr(race_state_service, "_pace", lambda conn, key: calls.append(key) or {"session_key": key})
    assert race_state_service.pace(None, 5) == race_state_service.pace(None, 5) == {"session_key": 5}
    assert calls == [5]
    session_cache.clear()


def test_variants_of_a_kind_are_kept_apart(monkeypatch):
    session_cache.clear()
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: (1,))
    assert session_cache.cached("a", None, 7, lambda: "lap 9", variant=9) == ("lap 9", False)
    assert session_cache.cached("a", None, 7, lambda: "lap 10", variant=10) == ("lap 10", False)
    assert session_cache.cached("a", None, 7, lambda: "lap 9 again", variant=9) == ("lap 9", True)
    assert session_cache.cached("a", None, 7, lambda: "whole race") == ("whole race", False)
    session_cache.clear()


def test_a_cut_pace_table_is_cached_apart_from_the_whole_race(monkeypatch):
    session_cache.clear()
    calls = []
    monkeypatch.setattr(session_cache, "fingerprint", lambda conn, key: (1,))
    monkeypatch.setattr(race_state_service, "_pace",
                        lambda conn, key, up_to_lap=None: calls.append(up_to_lap) or {"up_to_lap": up_to_lap})
    assert race_state_service.pace(None, 5, up_to_lap=9) == {"up_to_lap": 9}
    assert race_state_service.pace(None, 5) == {"up_to_lap": None}
    assert race_state_service.pace(None, 5, up_to_lap=9) == {"up_to_lap": 9}
    assert calls == [9, None]
    session_cache.clear()
