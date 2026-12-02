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
import shlex
import sys
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import Locator, Page, sync_playwright

BASE = os.environ.get("BASE_URL", "http://host.docker.internal:5173")
OUT = os.environ.get("OUT_DIR", "/out")
DESKTOP = {"width": 1280, "height": 900}
WIDE = {"width": 1440, "height": 900}  # the remaining pages (Task 11 of the remaining-pages slice)
WINNER, SECOND = 63, 3  # race 11377's P1 and P2 (RUS, VER), from /api/sessions/11377/results
TABLET = {"width": 820, "height": 1180}  # md: the assistant is a drawer on the right
PHONE = {"width": 390, "height": 844}
TIMEOUT_MS = 30_000
SAVED_QUESTION = "Who won the race, and by how much?"
CARD_TITLES = ["Key takeaways", "Result", "Race story", "Running order", "Positions", "Gap to the leader",
               "Highlights", "Tyre strategy", "Teammate battles", "Sector times"]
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
        "no failed requests": result.get("failed_requests") == [],
        "the anomalies list has rows": result.get("anomaly_rows", 0) > 0,
        "nothing wider than the phone on Compare": result.get("compare_phone_overflow_px") == 0,
        "Admin signed out": result.get("admin_signed_out") is True,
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
        "every card has its Ask button": result.get("ask_buttons_missing") == [],
        "the trace shows six stages": result.get("trace_stages") == 6,
        "the full page has no docked panel, a trace and 15 tools": all(
            (result.get(f"fullpage_{t}") or {}).get(k) == v
            for t in ("light", "dark") for k, v in (("docked_panel_gone", True), ("inspector_has_trace", True),
                                                     ("tool_count", 15))),
        "nothing wider than the phone in the sheet": result.get("mobile_overflow_px") == 0,
        "nothing wider than a 390 px phone": result.get("phone_overflow_px") == 0,
        "the badge in view in the phone sheet": result.get("badge_visible_in_sheet") is True,
        "the badge in view in the tablet drawer": result.get("badge_visible_in_drawer") is True,
    }
    return [name for name, met in checks.items() if not met]


def main() -> int:
    errors: list[str] = []
    failed_requests: list[str] = []
    result: dict = {}
    with sync_playwright() as p:
        # CHROMIUM_ARGS (shell-quoted): e.g. --host-resolver-rules="MAP localhost host.docker.internal" lets the container
        # reach the host's Vite and API as http://localhost, an origin the API's default CORS_ORIGINS already allows.
        browser = p.chromium.launch(args=shlex.split(os.environ.get("CHROMIUM_ARGS", "")))

        def open_page(path: str, viewport: dict) -> Page:
            page = browser.new_page(viewport=viewport)
            page.set_default_timeout(TIMEOUT_MS)
            page.on("console", lambda msg: errors.append(f"{path}: {msg.text}") if msg.type == "error" else None)
            page.on("pageerror", lambda exc: errors.append(f"{path}: page error: {exc}"))
            page.on("requestfailed", lambda req: failed_requests.append(f"{path}: {req.method} {req.url} {req.failure}"))
            page.on("response", lambda res: failed_requests.append(f"{path}: {res.status} {res.url}") if res.status >= 400 else None)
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
        not_ask = re.compile(r"^(?!Ask the assistant)")  # every card also has its Ask button
        takeaways = page.get_by_role("region", name="Key takeaways")
        takeaways.get_by_role("button", name=not_ask).first.wait_for()
        page.wait_for_load_state("networkidle")
        result["takeaways_count"] = takeaways.get_by_role("button", name=not_ask).count()
        story = page.get_by_role("region", name="Race story")
        story.get_by_role("button", name=not_ask).first.wait_for()
        result["story_moments"] = story.get_by_role("button", name=not_ask).count()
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

        # 8. The AI assistant slice: Ask buttons, the trace in the docked panel, the full page, the phone sheet. It
        # only picks saved examples (no model call: the free tier's quota is tiny) and never presses an Ask button.
        page = open_page("/?persona=fan", DESKTOP)
        page.get_by_role("region", name="Key takeaways").wait_for()
        page.wait_for_load_state("networkidle")
        result["ask_buttons_missing"] = [
            title for title in CARD_TITLES
            if page.get_by_role("button", name=f"Ask the assistant about {title}", exact=True).count() != 1]
        page.get_by_role("button").filter(has_text=SAVED_QUESTION).first.click()
        panel = page.get_by_role("complementary", name="Assistant")
        panel.get_by_text("Saved answer ·").wait_for()
        fold = panel.locator("summary").filter(has_text="Behind this answer").first
        fold.click()
        panel.get_by_role("list", name="Pipeline stages").wait_for()
        page.set_viewport_size({"width": 1280, "height": 1100})  # taller, so the stepper shows in the panel
        fold.evaluate("e => e.scrollIntoView({block: 'start'})")
        page.wait_for_timeout(500)
        result["trace_stages"] = panel.get_by_role("list", name="Pipeline stages").locator("> li").count()
        page.screenshot(path=f"{OUT}/phase8-ai-trace.png")
        for theme, name in (("light", "phase8-ai-fullpage.png"), ("dark", "phase8-ai-fullpage-dark.png")):
            page.goto(f"{BASE}/?persona=fan&theme={theme}")
            page.get_by_role("region", name="Key takeaways").wait_for()
            page.get_by_role("navigation", name="Pages").get_by_role("link", name="Assistant").click()
            page.wait_for_url(re.compile(r"/assistant"))
            page.get_by_role("heading", name="What the assistant can use").wait_for()
            page.get_by_role("button").filter(has_text=SAVED_QUESTION).first.click()
            inspector = page.get_by_role("region", name="Behind this answer")
            inspector.get_by_role("list", name="Pipeline stages").wait_for()
            page.wait_for_timeout(500)
            tools = page.get_by_role("region", name="What the assistant can use").locator("li")
            result[f"fullpage_{theme}"] = {
                "docked_panel_gone": page.get_by_role("complementary", name="Assistant").count() == 0,
                "inspector_has_trace": inspector.get_by_role("list", name="Pipeline stages").is_visible(),
                "tool_count": tools.count(),
                "overflow_px": page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"),
            }
            page.screenshot(path=f"{OUT}/{name}", full_page=True)
        page.close()
        page = open_page("/?persona=fan&theme=light", PHONE)
        page.get_by_role("region", name="Key takeaways").wait_for()
        page.get_by_role("button", name="Assistant", exact=True).click()
        dialog = page.get_by_role("dialog", name="Assistant")
        dialog.wait_for()
        page.wait_for_timeout(600)
        dialog.get_by_role("button").filter(has_text=SAVED_QUESTION).first.click()
        dialog.get_by_text("Saved answer ·").wait_for()
        result["mobile_overflow_px"] = page.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth")
        page.screenshot(path=f"{OUT}/phase8-ai-mobile.png")
        page.close()

        # 9. The remaining pages at 1440x900, dark: each must render its main card with no console error and no failed
        # request. Never presses an Ask button, never types the admin password, never starts a replay or a detection.
        def shot(page: Page, name: str, full: bool = True) -> None:
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(500)
            page.screenshot(path=f"{OUT}/phase8-s3-{name}.png", full_page=full)

        page = open_page("/?session=11377&persona=engineer&theme=dark", WIDE)
        page.get_by_role("region", name="Race at this moment").get_by_text("Lap ", exact=False).first.wait_for()
        shot(page, "engineer")
        page.close()

        page = open_page(f"/driver?session=11377&drivers={WINNER}&lap=30&theme=dark", WIDE)
        page.locator("main figure").first.wait_for()
        shot(page, "driver")
        page.close()

        page = open_page(f"/driver?session=11377&drivers={WINNER}&lap=30&theme=light", WIDE)
        page.locator("main figure").first.wait_for()
        shot(page, "driver-light")
        page.close()

        page = open_page(f"/compare?session=11377&drivers={WINNER},{SECOND}&lap=30&theme=dark", WIDE)
        page.locator("main figure").first.wait_for()
        shot(page, "compare")
        page.close()

        page = open_page(f"/compare?session=11377&drivers={WINNER},{SECOND}&lap=30&theme=dark", PHONE)
        page.locator("main figure").first.wait_for()
        result["compare_phone_overflow_px"] = page.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth")
        shot(page, "compare-phone")
        page.close()

        page = open_page("/anomalies?session=11377&theme=dark", WIDE)
        detail = page.locator("main a[href^='/anomalies/']").first
        detail.wait_for()
        result["anomaly_rows"] = page.locator("main table tbody tr").count()
        shot(page, "anomalies")
        detail.click()
        page.wait_for_url(re.compile(r"/anomalies/[0-9a-f-]{36}"))
        page.get_by_text("Speed against the baseline").first.wait_for()  # the segment card always renders (chart or why not)
        shot(page, "anomaly-detail")
        page.close()

        page = open_page(f"/replay?session=11377&drivers={WINNER}&lap=30&theme=dark", WIDE)
        page.locator("main figure").first.wait_for()
        shot(page, "replay")
        page.close()

        page = open_page("/admin?theme=dark", WIDE)
        page.get_by_label("Password", exact=False).first.wait_for()  # signed out: look only, never type
        result["admin_signed_out"] = page.get_by_text("Signed in", exact=False).count() == 0
        shot(page, "admin")
        page.close()

        browser.close()

    result["console_errors"] = errors
    result["failed_requests"] = failed_requests
    result["failed_expectations"] = expectations(result)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 1 if result["failed_expectations"] else 0


if __name__ == "__main__":
    sys.exit(main())
