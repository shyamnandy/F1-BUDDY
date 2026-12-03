import type { ReactNode } from "react";

/**
 * How much of the card grid a cell takes: a third, a half, two thirds or the whole row. The spans follow the middle
 * column's own width (container queries), not the window's: with the sidebar and the docked assistant beside it, a
 * 1440 px laptop leaves the cards about 760 px, too narrow for thirds. So there are two tiers:
 * - wide (64rem of room and more): `span` as named (s 4, m 6, l 8, full 12);
 * - narrow (42–64rem): `narrow` (s 5, m 6, l 7, full 12), by default a half for s and m and the row for l. A page
 *   sets `narrow` so every row still adds up to 12 (no holes).
 * Below 42rem the grid is one column.
 */
export type Span = "s" | "m" | "l" | "full";

// Written out whole so Tailwind sees each class.
const WIDE: Record<Span, string> = {
  s: "@5xl:col-span-4",
  m: "@5xl:col-span-6",
  l: "@5xl:col-span-8",
  full: "@5xl:col-span-12",
};
const NARROW: Record<Span, string> = {
  s: "@2xl:col-span-5",
  m: "@2xl:col-span-6",
  l: "@2xl:col-span-7",
  full: "@2xl:col-span-12",
};
const NARROW_DEFAULT: Record<Span, Span> = { s: "m", m: "m", l: "full", full: "full" };

/**
 * One grid cell that lets its card fill the row's height (cards in a row line up). `fit` keeps the card its own
 * height instead, for a card that would otherwise stretch into a block of empty space. `wide` is `span="full"`.
 */
export function Cell({ span = "m", narrow, wide = false, fit = false, children }:
  { span?: Span; narrow?: Span; wide?: boolean; fit?: boolean; children: ReactNode }) {
  const named = wide ? "full" : span;
  const placement = named === "full" && (narrow === undefined || narrow === "full")
    ? "col-span-full"
    : `${NARROW[narrow ?? NARROW_DEFAULT[named]]} ${WIDE[named]}`;
  return <div className={`min-w-0 ${fit ? "self-start" : "*:h-full"} ${placement}`}>{children}</div>;
}
