import type { ReactNode } from "react";

export type BadgeTone = "official" | "derived" | "approximate" | "neutral" | "accent";

// Text stays text-fg / text-muted / text-accent-ink so contrast holds in both themes.
const TONES: Record<BadgeTone, string> = {
  official: "border-line text-fg",
  derived: "border-line bg-seg text-fg",
  approximate: "border-dashed border-line text-muted",
  neutral: "border-transparent bg-seg text-muted",
  accent: "border-accent bg-card text-accent-ink",
};

/** Small label for where a number comes from (official, derived, approximate). */
export function Badge({ tone, title, children }: { tone: BadgeTone; title?: string; children: ReactNode }) {
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[12px] font-medium leading-tight ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
