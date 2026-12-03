"""Tool plumbing (spec §11.4): Pydantic arguments, JSON-schema declarations, and one execute() that turns every
failure into an error result for the model instead of an exception."""

from __future__ import annotations

import logging
import math
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Annotated, Any

from fastapi.encoders import jsonable_encoder
from psycopg_pool import ConnectionPool
from pydantic import BaseModel, BeforeValidator, ValidationError

from app.ai.context import AiContext, DriverRefError

log = logging.getLogger(__name__)

# A car number, acronym or name; the model may send numbers as integers.
DriverRef = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, int) else v)]
LAP_RANGE = r"^\d{1,3}-\d{1,3}$"


@dataclass
class ToolEnv:
    pool: ConnectionPool
    ai: AiContext  # cut at cutoff_lap when there is one (cut_ai_context)
    cutoff_lap: int | None = None  # live mode: the race so far ends at this lap


def require_lap(env: ToolEnv, lap: int) -> None:
    """Live mode: a lap after the cutoff hasn't happened yet, so no tool may read it."""
    if env.cutoff_lap is not None and lap > env.cutoff_lap:
        raise ValueError(f"Lap {lap} hasn't been run yet; the race is at lap {env.cutoff_lap} of {env.ai.lap_count}.")


@dataclass(frozen=True)
class Tool:
    name: str
    args: type[BaseModel]
    declaration: dict[str, Any]
    run: Callable[[Any, ToolEnv], dict[str, Any]]


@dataclass
class ToolOutcome:
    name: str
    arguments: dict[str, Any]
    result: dict[str, Any]
    duration_ms: int
    is_error: bool


REGISTRY: dict[str, Tool] = {}


def register(tool: Tool) -> Tool:
    REGISTRY[tool.name] = tool
    return tool


def declaration(name: str, description: str, properties: dict[str, Any], required: list[str]) -> dict[str, Any]:
    return {"type": "function", "name": name, "description": description,
            "parameters": {"type": "object", "properties": properties, "required": required}}


def execute(name: str, arguments: dict[str, Any] | None, env: ToolEnv) -> ToolOutcome:
    started = time.perf_counter()
    arguments = dict(arguments or {})

    def done(result: dict[str, Any], is_error: bool) -> ToolOutcome:
        return ToolOutcome(name, arguments, jsonable_encoder(result), round((time.perf_counter() - started) * 1000),
                           is_error)

    tool = REGISTRY.get(name)
    if tool is None:
        return done({"error": "unknown_tool", "message": f"There is no tool named {name}."}, True)
    try:
        args = tool.args.model_validate(arguments)
    except ValidationError as exc:
        details = [f"{'.'.join(str(p) for p in e['loc']) or 'arguments'}: {e['msg']}" for e in exc.errors()]
        return done({"error": "invalid_arguments", "details": details}, True)
    try:
        return done(tool.run(args, env), False)
    except DriverRefError as exc:
        return done({"error": "unknown_driver", "message": str(exc)}, True)
    except (LookupError, ValueError) as exc:  # the data can't answer this (no such lap, no telemetry, ...)
        return done({"error": "unavailable", "message": str(exc)}, True)
    except Exception:  # a bug: logged in full, never shown to the model or the user
        log.exception("tool %s failed with arguments %s", name, arguments)
        return done({"error": "internal_error", "message": "The tool failed; answer without it and say so."}, True)


def r(value: Any, digits: int = 1) -> Any:
    """Round for compact results; None and NaN become None."""
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return None
    return round(value, digits) if isinstance(value, float) else value


def compact(d: dict[str, Any], keys: tuple[str, ...], digits: int = 1) -> dict[str, Any]:
    """The given keys of d, rounded, without None values."""
    return {k: r(d.get(k), digits) for k in keys if d.get(k) is not None}


def lap_range(text: str) -> tuple[int, int]:
    first, last = (int(x) for x in text.split("-"))
    if first > last:
        raise ValueError(f"Lap range {text} runs backwards.")
    return first, last
