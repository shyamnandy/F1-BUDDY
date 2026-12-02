"""Browser check for Phase 8 slices 1 and 2A on the real Azerbaijan race (spec §15 "browser check per slice").

Runs inside the Playwright container, with the API's CORS_ORIGINS listing http://host.docker.internal:5173 and Vite
serving the frontend on the host. Vite answers 403 to a Host header it doesn't know, so allow the container's name:

    __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=host.docker.internal VITE_API_BASE_URL=http://host.docker.internal:8000 \
        npx vite --host 0.0.0.0 --port 5173 --strictPort
    MSYS_NO_PATHCONV=1 docker run --rm --ipc=host -v "C:/dev/F1-BUDDY/docs/screenshots:/out" \
        -v "C:/dev/F1-BUDDY/scripts:/scripts" mcr.microsoft.com/playwright/python:v1.65.2-noble \
        sh -c "pip install -q playwright==1.65.2; python /scripts/browser_check.py"

Saves docs/screenshots/phase8-s1-*.png and prints JSON with the console errors, the race strip's text at the
default moment and at lap 33, the running order's row count, whether a saved example answer was shown, whether the
HISTORICAL REPLAY badge stays in view in the phone sheet and the tablet drawer, and how many /state requests one
slider drag and one burst of arrow keys send. Exits 1, listing them under "failed_expectations", when any
expectation isn't met. Slice 2A adds the Fan Overview: the takeaway, story-moment and tyre-bar counts, and that
following the "Two Safety Car" takeaway moves the strip to lap 31 (phase8-s2a-fan.png). Standard library and Playwright only: nothing from the repository is imported.
"""

from __future__ import annotations

import json
import os
import re
import sys
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import Locator, Page, sync_playwright

BASE = os.environ.get("BASE_URL", "http://host.docker.internal:5173")
OUT = os.environ.get("OUT_DIR", "/out")
DESKTOP = {"width": 1280, "height": 900}
TABLET = {"width": 820, "height": 1180}  # md: the assistant is a drawer on the right
PHONE = {"width": 390, "height": 844}
TIMEOUT_MS = 30_000
STATE_REQUEST = re.compile(r"/api/sessions/\d+/state(\?|$)")
SETTLED_MS = 1000  # well past the slider's 200 ms pause, so a late commit would be counted


def strip_text(page: Page) -> str:
    """The race strip once its data is in (the lap line replaces the skeleton), on one line."""
    strip = page.get_by_role("region", name="Race at this moment")
    strip.get_by_text("Lap ", exact=False).first.wait_for()
    return " | ".join(line.strip() for line in strip.inner_text().splitlines() if line.strip())


def in_view(locator: Locator, viewport: dict) -> bool:
    """Visible and wholly inside the window."""
    box = locator.bounding_box() if locator.is_visible() else None
    return box is not None and (box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= viewport["width"]
                                and box["y"] + box["height"] <= viewport["height"])


def badge_in_assistant(page: Page, viewport: dict) -> bool:
    """Opens the assistant as a drawer or sheet and says whether its HISTORICAL REPLAY badge is in view."""
    page.get_by_role("button", name="Assistant", exact=True).click()
    dialog = page.get_by_role("dialog", name="Assistant")
    dialog.wait_for()
    page.wait_for_timeout(600)  # it slides in over 300 ms
    return in_view(dialog.get_by_text("HISTORICAL REPLAY", exact=True), viewport)


def count_state_requests(page: Page, gesture) -> tuple[int, str | None]:
    """The /state requests one gesture on the lap slider sends, and the lap it leaves in the link."""
    seen: list[str] = []

    def listener(request) -> None:
        if STATE_REQUEST.search(request.url):
            seen.append(request.url)

    page.on("request", listener)
    gesture()
    page.wait_for_timeout(SETTLED_MS)
    page.remove_listener("request", listener)
    return len(seen), parse_qs(urlparse(page.url).query).get("lap", [None])[0]


def expectations(result: dict) -> list[str]:
    """Each expectation that isn't met, in words."""
    checks = {
        "no console errors": result.get("console_errors") == [],
        "Lap 51 / 51 and Chequered flag by default": "Lap 51 / 51" in result.get("strip_default", "")
        and "Chequered flag" in result.get("strip_default", ""),
        "Safety Car at lap 33": "Lap 33 / 51" in result.get("strip_lap33", "")
        and "Safety Car" in result.get("strip_lap33", ""),
        "22 running-order rows": result.get("order_rows") == 22,
        "6 key takeaways": result.get("takeaways_count") == 6,
        "13 story moments": result.get("story_moments") == 13,
        "22 tyre-strategy rows": result.get("tyre_rows") == 22,
        "the Two Safety Car takeaway moves the strip to Lap 31 / 51": "Lap 31 / 51" in result.get("strip_takeaway", ""),
        "a saved answer shown without a model call": result.get("saved_answer_shown") is True,
        "one slider drag sends 1-2 /state requests": 1 <= result.get("state_requests_per_drag", 0) <= 2,
        "one burst of arrow keys sends 1-2 /state requests": 1 <= result.get("state_requests_per_key_burst", 0) <= 2,
        "nothing wider than a 390 px phone": result.get("phone_overflow_px") == 0,
        "the badge in view in the phone sheet": result.get("badge_visible_in_sheet") is True,
        "the badge in view in the tablet drawer": result.get("badge_visible_in_drawer") is True,
    }
    return [name for name, met in checks.items() if not met]


def main() -> int:
    errors: list[str] = []
    result: dict = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()

        def open_page(path: str, viewport: dict) -> Page:
            page = browser.new_page(viewport=viewport)
            page.set_default_timeout(TIMEOUT_MS)
            page.on("console", lambda msg: errors.append(f"{path}: {msg.text}") if msg.type == "error" else None)
            page.on("pageerror", lambda exc: errors.append(f"{path}: page error: {exc}"))
            page.goto(BASE + path)
            return page

        # 1. Fan, dark, the default moment (the last lap): the running order and the strip.
        page = open_page("/?persona=fan&theme=dark", DESKTOP)
        rows = page.get_by_role("region", name="Running order").locator("table tbody tr")
        rows.first.wait_for()
        result["strip_default"] = strip_text(page)
        result["order_rows"] = rows.count()
        page.screenshot(path=f"{OUT}/phase8-s1-fan-dark.png", full_page=True)
        page.close()

        # 2. Race Engineer, light, lap 33 (under the Safety Car), Verstappen's speed trace.
        page = open_page("/?persona=engineer&theme=light&lap=33&drivers=3", DESKTOP)
        page.locator("figure[aria-label^='Speed trace for'] .recharts-line-curve").wait_for()
        result["strip_lap33"] = strip_text(page)
        page.screenshot(path=f"{OUT}/phase8-s1-engineer-light.png", full_page=True)
        page.close()

        # 3. The docked assistant: the first example with a saved answer shows it without asking Gemini.
        page = open_page("/?persona=fan", DESKTOP)
        saved = page.get_by_role("button").filter(has_text="Saved answer")
        try:
            saved.first.wait_for()
            question = saved.first.locator("span.block").inner_text()
            saved.first.click()
            answer = page.get_by_role("log", name="Conversation").get_by_text("Saved answer ·")
            answer.wait_for()
            result["saved_question"] = question
            result["saved_answer_shown"] = answer.is_visible()
        except Exception as exc:  # no saved answer: record it rather than stop the other checks
            result["saved_answer_shown"] = False
            result["saved_answer_error"] = str(exc).splitlines()[0]
        page.screenshot(path=f"{OUT}/phase8-s1-assistant.png")
        page.close()

        # 4. Scrubbing commits a lap once per gesture (I1): a mouse drag from the last lap towards lap 15, with a
        # move every 30 ms (quicker than the slider's 200 ms pause), then ten quick arrow-key presses.
        page = open_page("/?persona=fan", DESKTOP)
        strip_text(page)
        page.wait_for_load_state("networkidle")
        box = page.get_by_role("slider", name="Lap").bounding_box()
        y, right = box["y"] + box["height"] / 2, box["x"] + box["width"] - 8  # the thumb at lap 51

        def drag() -> None:
            page.mouse.move(right, y)
            page.mouse.down()
            for i in range(1, 26):
                page.mouse.move(right - (right - box["x"] - box["width"] * 0.28) * i / 25, y)
                page.wait_for_timeout(30)
            page.mouse.up()

        def arrow_keys() -> None:
            page.get_by_role("slider", name="Lap").focus()
            for _ in range(10):
                page.keyboard.press("ArrowRight")

        result["state_requests_per_drag"], result["drag_committed_lap"] = count_state_requests(page, drag)
        result["state_requests_per_key_burst"], result["keys_committed_lap"] = count_state_requests(page, arrow_keys)
        page.close()

        # 5. Tablet: the assistant drawer covers the strip's badge, so it carries its own (I2).
        page = open_page("/?persona=fan", TABLET)
        strip_text(page)
        result["badge_visible_in_drawer"] = badge_in_assistant(page, TABLET)
        page.screenshot(path=f"{OUT}/phase8-s1-drawer.png")
        page.close()

        # 6. Phone, dark: the page itself (nothing may run wider than the screen), then the assistant sheet, which
        # covers the whole frame and so carries the badge (I2).
        page = open_page("/?persona=fan&theme=dark", PHONE)
        page.get_by_role("region", name="Running order").locator("table tbody tr").first.wait_for()
        result["phone_overflow_px"] = page.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth")
        page.screenshot(path=f"{OUT}/phase8-s1-phone-page.png", full_page=True)
        result["badge_visible_in_sheet"] = badge_in_assistant(page, PHONE)
        page.screenshot(path=f"{OUT}/phase8-s1-phone.png")
        page.close()

        # 7. Slice 2A, the Fan Overview at 1280x900: the cards fill, and a takeaway moves the dashboard.
        page = open_page("/?persona=fan", DESKTOP)
        takeaways = page.get_by_role("region", name="Key takeaways")
        takeaways.get_by_role("button").first.wait_for()
        result["takeaways_count"] = takeaways.get_by_role("button").count()
        story = page.get_by_role("region", name="Race story")
        story.get_by_role("button").first.wait_for()
        result["story_moments"] = story.get_by_role("button").count()
        tyres = page.get_by_role("region", name="Tyre strategy")
        tyres.get_by_role("img").first.wait_for()
        result["tyre_rows"] = tyres.get_by_role("img").count()
        page.wait_for_load_state("networkidle")
        page.screenshot(path=f"{OUT}/phase8-s2a-fan.png", full_page=True)
        takeaways.get_by_role("button", name=re.compile("Two Safety Car")).click()
        page.wait_for_url(re.compile(r"lap=31"))
        page.get_by_role("region", name="Race at this moment").get_by_text("Lap 31 / 51").wait_for()
        result["strip_takeaway"] = strip_text(page)
        page.close()

        browser.close()

    result["console_errors"] = errors
    result["failed_expectations"] = expectations(result)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 1 if result["failed_expectations"] else 0


if __name__ == "__main__":
    sys.exit(main())
