"""The assistant's tools (spec §11.4). Importing this package registers them all."""

from app.ai.tools import analysis, circuit, events, laps, race  # noqa: F401  (registration)
from app.ai.tools.base import REGISTRY, ToolEnv, ToolOutcome, execute


def declarations() -> list[dict]:
    return [tool.declaration for tool in REGISTRY.values()]


__all__ = ["REGISTRY", "ToolEnv", "ToolOutcome", "declarations", "execute"]
