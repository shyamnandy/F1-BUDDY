"""Gemini through google-genai's Interactions API (spec §11.1-11.2), stateless.

- store=False: Google keeps no conversation; the history lives on our side and is sent whole each time.
- Model-generated steps go back into the history exactly as received (thought steps carry the signatures that
  Gemini 3 and later require for function calling).
- The SDK's own retries are off (interactions.create otherwise retries 408/409/429/5xx four times); the loop
  decides what to do with each error.
- Errors become QuotaExceeded (kind "daily", "minute" or "none") or ModelUnavailable.
"""

from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass, field
from typing import Any, Protocol

DEFAULT_TIMEOUT_S = 30.0  # real answers took 1-4 s; past this, the other model gets the question
MAX_OUTPUT_TOKENS = 2048


class QuotaExceeded(Exception):
    """A 429. kind: "daily" (until midnight Pacific), "minute" (wait retry_after_s) or "none" (no free quota)."""

    def __init__(self, kind: str, retry_after_s: float | None = None, message: str = "") -> None:
        super().__init__(message or f"quota exceeded ({kind})")
        self.kind, self.retry_after_s = kind, retry_after_s


class ModelUnavailable(Exception):
    """The model couldn't answer: overloaded, unreachable, a rejected key or request. overloaded: a 503 ("high
    demand") or a timeout, which another model may not share."""

    def __init__(self, message: str, overloaded: bool = False) -> None:
        super().__init__(message)
        self.overloaded = overloaded


@dataclass
class ModelTurn:
    steps: list[dict[str, Any]]  # model-generated steps, unchanged, for the history
    status: str
    text: str
    function_calls: list[dict[str, Any]]  # {"id", "name", "arguments"}
    usage: dict[str, int]
    problem: str | None = None  # blocked, empty, incomplete or failed


class ModelClient(Protocol):
    def create(self, *, model: str, system: str, history: list[dict[str, Any]], tools: list[dict[str, Any]],
               thinking_level: str) -> ModelTurn: ...


def http_options(timeout_s: float = DEFAULT_TIMEOUT_S, base_url: str | None = None, relay_secret: str | None = None):
    """The SDK's transport settings. base_url and relay_secret send the requests through the Gemini relay
    (frontend/api/gemini.ts): Google refuses most calls from Render's Singapore addresses ("User location is not
    supported"), so production sends them from Vercel's US region instead."""
    from google.genai import types

    extra: dict[str, Any] = {}
    if base_url:
        extra["base_url"] = base_url
    if relay_secret:
        extra["headers"] = {"x-relay-secret": relay_secret}
    return types.HttpOptions(retry_options=types.HttpRetryOptions(attempts=1), timeout=int(timeout_s * 1000), **extra)


def parse_turn(steps: list[dict[str, Any]], status: str, usage: dict[str, Any] | None) -> ModelTurn:
    texts, calls, errors = [], [], []
    for step in steps:
        if step.get("type") == "function_call":
            calls.append({"id": step.get("id"), "name": step.get("name"), "arguments": step.get("arguments") or {}})
        elif step.get("type") == "model_output":
            if step.get("error"):
                errors.append(step["error"].get("message") or step["error"].get("code") or "error")
            texts += [c.get("text") or "" for c in step.get("content") or [] if c.get("type") == "text"]
    usage = usage or {}
    tokens = {"input_tokens": usage.get("total_input_tokens") or 0,
              "output_tokens": (usage.get("total_output_tokens") or 0) + (usage.get("total_thought_tokens") or 0),
              "total_tokens": usage.get("total_tokens") or 0}
    text = "".join(texts).strip()
    problem = None
    if errors:
        problem = "blocked: the model returned no answer (" + "; ".join(errors) + ")"
    elif status in ("failed", "cancelled", "budget_exceeded"):
        problem = f"failed: the model stopped ({status})"
    elif status == "incomplete":
        problem = "incomplete: the answer was cut off"
    elif not calls and not text:
        problem = "empty: the model returned neither an answer nor a tool call"
    return ModelTurn(steps, status, text, calls, tokens, problem)


def classify_error(exc: Exception) -> Exception:
    status = getattr(exc, "status_code", None)
    if not isinstance(status, int):
        status = getattr(exc, "code", None) if isinstance(getattr(exc, "code", None), int) else None
    body = getattr(exc, "body", None) or getattr(exc, "message", None) or str(exc)
    if not isinstance(body, str):
        body = json.dumps(body, default=str)
    if status == 429 or "RESOURCE_EXHAUSTED" in body:
        if re.search(r"limit:\s*0\b", body):
            return QuotaExceeded("none", None, "this model has no free quota on the project")
        ids = re.findall(r'"quotaId"\s*:\s*"([^"]+)"', body)
        delay = re.search(r'"retryDelay"\s*:\s*"([\d.]+)s"', body) or re.search(r"retry in ([\d.]+)s", body)
        if any("PerDay" in i or "Daily" in i for i in ids):
            return QuotaExceeded("daily", None, "daily quota used up")
        return QuotaExceeded("minute", float(delay.group(1)) if delay else None, "per-minute quota reached")
    if status == 503:
        return ModelUnavailable("the model is overloaded right now", overloaded=True)
    if status is not None and status >= 500:
        return ModelUnavailable(f"the model service is unavailable ({status})")
    if status in (401, 403):
        return ModelUnavailable("the API key was rejected (check GEMINI_API_KEY)")
    if status == 404:
        return ModelUnavailable("the model was not found (check GEMINI_MODEL)")
    if status is not None and status >= 400:
        detail = re.search(r'"message"\s*:\s*"([^"]{0,200})', body)
        return ModelUnavailable(f"the request was rejected ({status}): {detail.group(1) if detail else ''}".strip())
    if isinstance(exc, TimeoutError) or "Timeout" in type(exc).__name__:
        return ModelUnavailable("the model did not answer within the time limit", overloaded=True)
    return ModelUnavailable(f"could not reach the model ({type(exc).__name__})")


@dataclass
class GeminiClient:
    api_key: str
    timeout_s: float = DEFAULT_TIMEOUT_S
    base_url: str | None = None  # the Gemini relay, when set (GEMINI_BASE_URL)
    relay_secret: str | None = field(default=None, repr=False)  # GEMINI_RELAY_SECRET
    _client: Any = field(default=None, init=False, repr=False)

    @classmethod
    def from_env(cls, api_key: str) -> "GeminiClient":
        env = lambda name: os.environ.get(name, "").strip() or None  # noqa: E731
        return cls(api_key, base_url=env("GEMINI_BASE_URL"), relay_secret=env("GEMINI_RELAY_SECRET"))

    def __post_init__(self) -> None:
        from google import genai

        self._client = genai.Client(api_key=self.api_key,
                                    http_options=http_options(self.timeout_s, self.base_url, self.relay_secret))

    def create(self, *, model: str, system: str, history: list[dict[str, Any]], tools: list[dict[str, Any]],
               thinking_level: str) -> ModelTurn:
        try:
            interaction = self._client.interactions.create(
                model=model, input=history, tools=tools, system_instruction=system, store=False,
                generation_config={"thinking_level": thinking_level, "tool_choice": "auto",
                                   "max_output_tokens": MAX_OUTPUT_TOKENS})
        except Exception as exc:  # every SDK and transport error, classified for the loop
            raise classify_error(exc) from exc
        steps = [step.model_dump() for step in interaction.steps or []]
        usage = interaction.usage.model_dump() if interaction.usage is not None else None
        return parse_turn(steps, str(interaction.status), usage)
