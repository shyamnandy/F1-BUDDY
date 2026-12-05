import type { ReactNode } from "react";

const TREND = { better: "text-accent-ink", worse: "text-red", neutral: "text-muted" } as const;
const ARROW = { up: "↑", down: "↓", none: "" } as const;

/**
 * A small floating chip: an optional icon and label, then an arrow and a signed delta (spec §7.2). The arrow and the
 * sign carry the meaning as well as the colour (orange ink for better, red for worse).
 */
export function DeltaChip({ label, delta, arrow, trend, icon, className = "" }: {
  label?: string; delta: string; arrow: "up" | "down" | "none"; trend: "better" | "worse" | "neutral";
  icon?: ReactNode; className?: string;
}) {
  const tone = TREND[trend];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-chip px-2 py-1 text-[12px] font-medium leading-none text-fg shadow-[0_1px_2px_rgba(58,42,32,.06),0_6px_16px_-8px_rgba(58,42,32,.25)] ${className}`}>
      {icon}
      {label && <span>{label}</span>}
      {arrow !== "none" && <span aria-hidden="true" className={tone}>{ARROW[arrow]}</span>}
      <span className={`tabular ${tone}`}>{delta}</span>
    </span>
  );
}
