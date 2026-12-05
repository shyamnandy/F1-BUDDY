import { useId, type ReactNode } from "react";

import { Eyebrow } from "./Eyebrow";

export interface SectionProps {
  /** "01": the section's place in the page's story, in a small orange square. */
  index?: string;
  eyebrow?: string;
  title: string;
  /** One line under the heading saying what the section answers. */
  lede?: string;
  actions?: ReactNode;
  children: ReactNode;
  tone?: "panel" | "contrast";
  /** stacked: heading row above the content; side: heading column on the left from 64rem of room. */
  layout?: "stacked" | "side";
  /** Eyebrow and a smaller title on one line, no lede: for a page's first section, so its content starts high. */
  compact?: boolean;
  className?: string;
}

/**
 * The rounded warm panel every page is built from (spec §7.2). Its children sit on the 12-column card grid, so
 * `Cell` spans work inside it as they did on the page.
 */
export function Section({
  index, eyebrow, title, lede, actions, children, tone = "panel", layout = "stacked", compact = false, className = "",
}: SectionProps) {
  const id = useId();
  const contrast = tone === "contrast";
  const quiet = contrast ? "text-contrast-muted" : "text-muted";
  const side = layout === "side";

  const heading = (
    <div className={compact ? "flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2" : "min-w-0"}>
      {(index || eyebrow) && (
        <div className={`flex items-center gap-3 ${compact ? "" : "mb-3"}`}>
          {index && (
            <span className="tabular inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-accent px-1.5 text-[12px] font-medium text-on-accent">
              {index}
            </span>
          )}
          {eyebrow && <Eyebrow tone={contrast ? "accent" : "muted"} className={quiet}>{eyebrow}</Eyebrow>}
        </div>
      )}
      <h2 id={id} className={`font-light tracking-[-0.015em] ${compact ? "text-[24px] leading-tight" : "text-[30px] leading-[1.1]"}`}>
        {title}
      </h2>
      {lede && !compact && <p className={`mt-2 max-w-[60ch] text-[14px] leading-relaxed ${quiet}`}>{lede}</p>}
    </div>
  );

  return (
    <section aria-labelledby={id}
      className={`min-w-0 rounded-[24px] p-5 sm:p-8 ${contrast
        ? "bg-linear-to-b from-contrast-bg to-contrast-bg-2 text-contrast-fg"
        : "bg-panel text-fg"} ${side ? "@5xl:grid @5xl:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] @5xl:gap-10" : ""} ${className}`}>
      <header className={`flex flex-wrap items-end justify-between gap-4 ${side ? "mb-6 @5xl:mb-0 @5xl:flex-col @5xl:items-start @5xl:justify-start" : compact ? "mb-5" : "mb-7"}`}>
        {heading}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className="grid min-w-0 content-start gap-4 @2xl:grid-cols-12">{children}</div>
    </section>
  );
}

/** The espresso panel: one per page at most, for the assistant's read of the race. */
export function ContrastPanel(props: Omit<SectionProps, "tone">) {
  return <Section {...props} tone="contrast" />;
}
