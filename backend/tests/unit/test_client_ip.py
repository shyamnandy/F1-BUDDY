"""The visitor's IP for per-IP limits (spec §14, §16): a trusted proxy header on Render, the socket address locally."""

from types import SimpleNamespace

from starlette.requests import Request

from app.utils.client_ip import client_ip


def make_request(header_name: str, headers: dict[str, str], peer: tuple[str, int] | None = ("10.0.0.7", 5000)) -> Request:
    app = SimpleNamespace(state=SimpleNamespace(client_ip_header=header_name))
    scope = {"type": "http", "app": app, "client": peer,
             "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()]}
    return Request(scope)


def test_without_a_configured_header_it_uses_the_socket_address_and_ignores_forwarded_headers():
    request = make_request("", {"X-Forwarded-For": "1.2.3.4", "True-Client-IP": "5.6.7.8"})
    assert client_ip(request) == "10.0.0.7"


def test_the_configured_header_wins_over_the_socket_address():
    request = make_request("True-Client-IP", {"True-Client-IP": " 203.0.113.9 "})
    assert client_ip(request) == "203.0.113.9"


def test_a_list_valued_header_uses_its_first_address():
    request = make_request("CF-Connecting-IP", {"CF-Connecting-IP": "203.0.113.9, 10.0.0.1"})
    assert client_ip(request) == "203.0.113.9"


def test_a_configured_header_that_is_missing_falls_back_to_the_socket_address():
    request = make_request("True-Client-IP", {"X-Forwarded-For": "1.2.3.4"})
    assert client_ip(request) == "10.0.0.7"


def test_no_socket_address_and_no_header_gives_unknown():
    assert client_ip(make_request("", {}, peer=None)) == "unknown"
