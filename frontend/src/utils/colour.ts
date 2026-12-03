/**
 * Colour helpers for chart marks (spec §13; global constraint: non-text marks at least 3:1 in both themes).
 * Team colours arrive from OpenF1 as they are, and some (Mercedes teal, McLaren papaya) are too light for the white
 * card. A line in such a colour is drawn darker on a light card, or lighter on a dark one, in small steps, so it
 * stays recognisably the team's colour while meeting the contrast floor.
 */

/** The --card surfaces from index.css, which every chart sits on. */
export const CARD_SURFACE = { light: "#FFFFFF", dark: "#151920" } as const;

type Rgb = [number, number, number];

const STEPS = 20;  // 5% of the way to black (or white) per step

function parse(hex: string): Rgb | null {
  const digits = hex.replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(digits)) return null;
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16)) as Rgb;
}

const toHex = (rgb: Rgb): string =>
  `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/** WCAG relative luminance. */
function luminance([r, g, b]: Rgb): number {
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function ratio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG contrast ratio of two "#RRGGBB" colours (1 to 21); NaN if either isn't one. */
export function contrast(a: string, b: string): number {
  const x = parse(a);
  const y = parse(b);
  return x && y ? ratio(x, y) : Number.NaN;
}

/** `a` laid at `weight` (0–1) over `b`, as CSS `color-mix(in srgb, a weight, b)`; `b` if either isn't "#RRGGBB". */
export function mix(a: string, b: string, weight: number): string {
  const x = parse(a);
  const y = parse(b);
  if (!x || !y) return b;
  return toHex(x.map((c, i) => Math.round(c * weight + y[i] * (1 - weight))) as Rgb);
}

/**
 * `hex` unchanged when it already has `min` contrast on `background`; otherwise the first 5% step towards black
 * (light background) or white (dark background) that does. Anything that isn't "#RRGGBB" comes back unchanged.
 */
export function readableOn(hex: string, background: string, min = 3): string {
  const colour = parse(hex);
  const surface = parse(background);
  if (!colour || !surface || ratio(colour, surface) >= min) return hex;
  // Above this luminance black contrasts more with the surface than white does.
  const towards: Rgb = luminance(surface) > 0.179 ? [0, 0, 0] : [255, 255, 255];
  for (let step = 1; step <= STEPS; step++) {
    const t = step / STEPS;
    const mixed = colour.map((c, i) => Math.round(c + (towards[i] - c) * t)) as Rgb;
    if (ratio(mixed, surface) >= min) return toHex(mixed);
  }
  return toHex(towards);
}
