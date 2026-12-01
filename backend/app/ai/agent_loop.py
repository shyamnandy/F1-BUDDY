"""The manual function-calling loop (spec §11.2). The SDK's automatic function calling is never used: the backend
validates arguments, runs the tools, keeps the evidence and enforces the limits itself.

Per question: at most 4 model calls (aim: tools, then the answer). Quota errors are never retried in a loop: a
per-minute 429 waits once (if the wait is short); a daily 429 marks the model used up for the Pacific day and
starts the question again on the fallback (thought signatures belong to one model, so the history restarts);
if the fallback is used up too, the user gets the quota message. An overloaded model (503) hands the question
to the other model once, without counting as used up. Unverified numbers get one regeneration."""

from __future__ import annotations

import json
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from typing import Any, Protocol

from app.ai.grounding import Grounding, check
from app.ai.llm_client import ModelClient, ModelUnavailable, QuotaExceeded
from app.ai.prompts import first_message, regrounding_message
from app.ai.prompts import system_prompt as persona_prompt
from app.ai.tools.base import ToolOutcome

MAX_CALLS = 4
MAX_MINUTE_WAIT_S = 20.0
QUOTA_MESSAGE = "AI quota reached for today; it resets at midnight Pacific time (about 12:30–1:30 PM IST)."
BUSY_MESSAGE = "The AI model is busy right now (per-minute limit). Try again in a minute."
INTENTS = (("compare_drivers", "driver_comparison"), ("analyze_lap", "lap_analysis"),
           ("analyze_speed", "telemetry_analysis"), ("analyze_braking", "telemetry_analysis"),
           ("analyze_throttle", "telemetry_analysis"), ("analyze_rpm", "telemetry_analysis"),
           ("get_anomalies", "anomalies"), ("analyze_race_event", "race_event"), ("get_race_result", "result"),
           ("get_running_order", "running_order"), ("get_race_control", "race_control"),
           ("get_lap_times", "lap_times"),
           ("lookup_knowledge", "knowledge"))


class QuotaStore(Protocol):
    def choose(self, exclude: str | None = None) -> tuple[str, bool] | None: ...
    def record(self, model: str, usage: dict[str, int]) -> None: ...
    def exhausted(self, model: str) -> None: ...
    def overloaded(self, model: str) -> None: ...


@dataclass
class LoopResult:
    answer: str | None
    message: str | None  # shown instead of an answer when there is none
    failure: str | None = None  # quota, busy, unavailable or no_answer (when there is no answer)
    tool_calls: list[ToolOutcome] = field(default_factory=list)
    model: str | None = None
    fallback_used: bool = False
    model_calls: int = 0
    usage: dict[str, int] = field(default_factory=lambda: {"input_tokens": 0, "output_tokens": 0})
    grounding: Grounding | None = None
    intent: str = "general"


def intent_of(names: list[str]) -> str:
    chosen = set(names)
    return next((intent for name, intent in INTENTS if name in chosen), "general")


def _problem_message(problem: str) -> str:
    if problem.startswith("blocked"):
        return "The model declined to answer this question. Try rephrasing it."
    return "The model returned no usable answer. Try rephrasing the question."


class AgentLoop:
    def __init__(self, client: ModelClient, quota: QuotaStore, run_tool: Callable[[str, dict[str, Any]], ToolOutcome],
                 *, declarations: list[dict[str, Any]], thinking_level: str = "low", grounding_retry: bool = True,
                 max_calls: int = MAX_CALLS, sleep: Callable[[float], None] = time.sleep,
                 system_prompt: str = persona_prompt("engineer")) -> None:
        self.client, self.quota, self.run_tool, self.declarations = client, quota, run_tool, declarations
        self.system_prompt = system_prompt
        self.thinking_level, self.grounding_retry, self.max_calls, self.sleep = (thinking_level, grounding_retry,
                                                                                  max_calls, sleep)

    def _run_tools(self, calls: list[dict[str, Any]]) -> list[ToolOutcome]:
        if len(calls) == 1:
            return [self.run_tool(calls[0]["name"], calls[0]["arguments"])]
        with ThreadPoolExecutor(max_workers=min(4, len(calls))) as pool:
            return list(pool.map(lambda c: self.run_tool(c["name"], c["arguments"]), calls))  # keeps call order

    def run(self, question: str, context: str) -> LoopResult:
        result = LoopResult(answer=None, message=None)
        choice = self.quota.choose()
        if choice is None:
            result.message, result.failure = QUOTA_MESSAGE, "quota"
            return result
        result.model, result.fallback_used = choice
        start = first_message(context, question)
        history: list[dict[str, Any]] = [start]
        waited = switched = regrounded = False
        while True:
            if result.model_calls >= self.max_calls:
                result.message = "The question needed more steps than allowed. Try a narrower question."
                result.failure = "no_answer"
                return result
            try:
                turn = self.client.create(model=result.model, system=self.system_prompt, history=history,
                                          tools=self.declarations, thinking_level=self.thinking_level)
            except QuotaExceeded as exc:
                if exc.kind == "minute":
                    if not waited and (exc.retry_after_s or 0) <= MAX_MINUTE_WAIT_S:
                        waited = True
                        self.sleep(exc.retry_after_s or 5.0)
                        continue
                    result.message, result.failure = BUSY_MESSAGE, "busy"
                    return result
                self.quota.exhausted(result.model)  # daily, or no free quota for this model at all
                nxt = None if switched else self.quota.choose()
                if nxt is None or nxt[0] == result.model:
                    result.message, result.failure = QUOTA_MESSAGE, "quota"
                    return result
                result.model, result.fallback_used = nxt
                switched = True
                history, result.tool_calls, regrounded = [start], [], False
                continue
            except ModelUnavailable as exc:
                if exc.overloaded:
                    self.quota.overloaded(result.model)
                if exc.overloaded and not switched:
                    other = self.quota.choose(exclude=result.model)
                    if other is not None:
                        result.model, result.fallback_used = other
                        switched = True
                        history, result.tool_calls, regrounded = [start], [], False
                        continue
                result.message = f"The AI model is unavailable right now ({exc}). Try again later."
                result.failure = "unavailable"
                return result

            result.model_calls += 1
            self.quota.record(result.model, turn.usage)
            result.usage["input_tokens"] += turn.usage.get("input_tokens", 0)
            result.usage["output_tokens"] += turn.usage.get("output_tokens", 0)
            if turn.problem and not turn.function_calls:
                result.message, result.failure = _problem_message(turn.problem), "no_answer"
                return result
            history.extend(turn.steps)  # unchanged: never merged, split or rebuilt

            if turn.function_calls:
                outcomes = self._run_tools(turn.function_calls)
                result.tool_calls.extend(outcomes)
                for call, outcome in zip(turn.function_calls, outcomes):
                    history.append({"type": "function_result", "name": call["name"], "call_id": call["id"],
                                    "result": [{"type": "text", "text": json.dumps(outcome.result)}],
                                    "is_error": outcome.is_error})
                result.intent = intent_of([o.name for o in result.tool_calls])
                continue

            grounding = check(turn.text, [o.result for o in result.tool_calls], context)
            if (not grounding.verified and self.grounding_retry and not regrounded
                    and result.model_calls < self.max_calls):
                regrounded = True
                history.append(regrounding_message(grounding.unverified_numbers))
                continue
            result.answer, result.grounding = turn.text, grounding
            result.intent = intent_of([o.name for o in result.tool_calls])
            return result
