import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { CARD_SURFACE, contrast } from "../src/utils/colour";

/** The `--name: #hex` pairs of one theme block in index.css. */
// Read from disk: the test config turns CSS imports (even ?raw) into empty modules.
const css = readFileSync(`${process.cwd()}/src/index.css`, "utf8");

function tokens(block: string): Record<string, string> {
  const start = css.indexOf(block);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]));
}

const THEMES = { light: tokens(':root, [data-theme="light"]'), dark: tokens('[data-theme="dark"] {') };

describe.each(Object.entries(THEMES))("the %s theme", (name, t) => {
  it.each(["bg", "panel", "card"])("reads text, muted text and orange text on --%s at 4.5:1", (surface) => {
    expect(contrast(t.fg, t[surface])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.muted, t[surface])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["accent-ink"], t[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it("reads the contrast panel's text on both ends of its gradient", () => {
    for (const end of ["contrast-bg", "contrast-bg-2"]) {
      expect(contrast(t["contrast-fg"], t[end])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t["contrast-muted"], t[end])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps input borders and status colours at 3:1 on the card", () => {
    for (const key of ["field-line", "green", "amber", "red"]) expect(contrast(t[key], t.card)).toBeGreaterThanOrEqual(3);
  });

  it("is the surface the chart colours are checked against", () => {
    expect(CARD_SURFACE[name as "light" | "dark"].toLowerCase()).toBe(t.card.toLowerCase());
  });
});

it("puts dark text on the orange buttons at 4.5:1", () => {
  expect(contrast(THEMES.light.fg, THEMES.light.accent)).toBeGreaterThanOrEqual(4.5);
});
