"""Site settings: what the admin sets for every visitor (the in-page logo and the browser-tab icon)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, model_validator

Logo = Literal["side", "front"]
Favicon = Literal["orange", "side", "front"]


class SiteSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")
    logo: Logo
    favicon: Favicon


class SiteSettingsUpdate(BaseModel):
    """The settings to change; the ones left out keep their values."""
    model_config = ConfigDict(extra="forbid")
    logo: Logo | None = None
    favicon: Favicon | None = None

    @model_validator(mode="after")
    def _something_to_change(self) -> SiteSettingsUpdate:
        if self.logo is None and self.favicon is None:
            raise ValueError("Give logo, favicon or both.")
        return self
