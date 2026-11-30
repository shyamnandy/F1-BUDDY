"""Admin auth (spec §14): Argon2id password hashes, HS256 tokens that expire after an hour, a login rate limit."""

import time

import jwt
import pytest

from app.auth import passwords
from app.auth.limiter import RateLimiter
from app.auth.passwords import hash_password, verify_password
from app.auth.tokens import EXPIRES_IN_S, InvalidToken, create_token, verify_token

SECRET = "s" * 40


# ------------------------------------------------------------------ passwords

def test_a_password_verifies_against_its_hash_and_nothing_else():
    stored = hash_password("correct horse battery staple")
    assert stored.startswith("$argon2id$v=19$m=19456,t=2,p=1$")  # OWASP's minimum Argon2id parameters
    assert verify_password(stored, "correct horse battery staple")
    assert not verify_password(stored, "Correct horse battery staple")


@pytest.mark.parametrize("stored", ["", "not-a-hash", "$argon2id$v=19$m=19456,t=2,p=1$broken"])
def test_a_malformed_hash_never_verifies(stored):
    assert not verify_password(stored, "anything")


def test_the_hash_command_prints_a_hash_of_the_password(monkeypatch, capsys):
    answers = iter(["a long enough password", "a long enough password"])
    monkeypatch.setattr("getpass.getpass", lambda prompt="": next(answers))
    assert passwords.main() == 0
    assert verify_password(capsys.readouterr().out.strip(), "a long enough password")


@pytest.mark.parametrize("answers", [["too short", "too short"], ["a long enough password", "a different password"]])
def test_the_hash_command_refuses_short_or_mismatched_passwords(monkeypatch, capsys, answers):
    replies = iter(answers)
    monkeypatch.setattr("getpass.getpass", lambda prompt="": next(replies))
    assert passwords.main() == 1
    assert capsys.readouterr().out == ""


# ------------------------------------------------------------------ tokens

def test_a_token_names_the_admin_and_expires_in_an_hour():
    token, expires_in = create_token(SECRET, now=1_000_000)
    claims = jwt.decode(token, SECRET, algorithms=["HS256"], options={"verify_exp": False})
    assert claims == {"sub": "admin", "iat": 1_000_000, "exp": 1_003_600}
    assert expires_in == EXPIRES_IN_S == 3600


def test_a_fresh_token_verifies():
    token, _ = create_token(SECRET)
    assert verify_token(token, SECRET)["sub"] == "admin"


def tampered(token):
    head, body, signature = token.split(".")
    return ".".join([head, body, ("A" if signature[0] != "A" else "B") + signature[1:]])


def claims(**extra):
    now = int(time.time())
    return {"sub": "admin", "iat": now, "exp": now + 60, **extra}


@pytest.mark.parametrize("make", [
    lambda: create_token(SECRET, now=time.time() - 3601)[0],  # expired
    lambda: create_token("x" * 40)[0],  # signed with another secret
    lambda: tampered(create_token(SECRET)[0]),
    lambda: jwt.encode(claims(), None, algorithm=None),  # unsigned ("alg": "none")
    lambda: jwt.encode(claims(sub="someone"), SECRET, algorithm="HS256"),
    lambda: jwt.encode({"sub": "admin", "iat": int(time.time())}, SECRET, algorithm="HS256"),  # never expires
    lambda: "not.a.token",
], ids=["expired", "other-secret", "tampered", "unsigned", "other-subject", "no-expiry", "garbage"])
def test_bad_tokens_are_refused(make):
    with pytest.raises(InvalidToken):
        verify_token(make(), SECRET)


# ------------------------------------------------------------------ login rate limit

class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def test_five_attempts_a_minute_per_client():
    clock = Clock()
    limiter = RateLimiter(limit=5, window_s=60, clock=clock)
    assert [limiter.hit("203.0.113.7") for _ in range(5)] == [None] * 5
    clock.now += 10
    assert limiter.hit("203.0.113.7") == pytest.approx(50.0)  # the first attempt leaves the window at 1060
    assert limiter.hit("198.51.100.2") is None  # other clients are unaffected
    clock.now += 50
    assert limiter.hit("203.0.113.7") is None


def test_the_limiter_forgets_old_clients_so_its_memory_stays_bounded():
    clock = Clock()
    limiter = RateLimiter(limit=1, window_s=60, clock=clock, max_clients=2)
    limiter.hit("a"), limiter.hit("b")
    clock.now += 61
    limiter.hit("c")  # a and b have left the window: forgotten
    assert len(limiter) == 1
    limiter.hit("d"), limiter.hit("e")  # still full of active clients: the oldest (c) goes
    assert len(limiter) == 2 and limiter.hit("e") is not None
