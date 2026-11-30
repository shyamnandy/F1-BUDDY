"""The admin password (spec §14): an Argon2id hash in ADMIN_PASSWORD_HASH, never the password itself.

Hashes use OWASP's minimum Argon2id parameters (19 MiB of memory, 2 iterations, 1 lane). Verification
uses the parameters stored in the hash, and only one runs at a time, so a burst of login attempts can't
add up to hundreds of MiB on a 512 MB host.

    python -m app.auth.passwords      asks for a password and prints its hash for ADMIN_PASSWORD_HASH
"""

from __future__ import annotations

import getpass
import sys
import threading

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

MIN_LENGTH = 12

_hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
_one_at_a_time = threading.Lock()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(stored_hash: str, password: str) -> bool:
    """False for a wrong password and for a malformed hash (never raises)."""
    with _one_at_a_time:
        try:
            return _hasher.verify(stored_hash, password)
        except (VerificationError, InvalidHashError):
            return False


def main() -> int:
    password = getpass.getpass("Admin password: ")
    if len(password) < MIN_LENGTH:
        print(f"Use at least {MIN_LENGTH} characters.", file=sys.stderr)
        return 1
    if getpass.getpass("Same again: ") != password:
        print("The two passwords don't match.", file=sys.stderr)
        return 1
    print(hash_password(password))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
