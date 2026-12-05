"""Site settings: what the admin sets for every visitor (the in-page logo)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict


class SiteSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")
    logo: Literal["side", "front"]
