import type { ReactNode } from "react";

/**
 * One grid cell that lets its card fill the row's height (cards in a row line up). `fit` keeps the card its own
 * height instead, for a card that would otherwise stretch into a block of empty space.
 */
export function Cell({ wide = false, fit = false, children }: { wide?: boolean; fit?: boolean; children: ReactNode }) {
  return <div className={`min-w-0 ${fit ? "self-start" : "*:h-full"} ${wide ? "lg:col-span-2" : ""}`}>{children}</div>;
}
