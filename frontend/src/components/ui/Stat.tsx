import type { ReactNode } from "react";

/** A row of headline numbers (spec §7.2): 2–5 stats, wrapping on narrow widths. */
export function StatRow({ children, label, className = "" }: { children: ReactNode; label?: string; className?: string }) {
  return <dl aria-label={label} className={`flex flex-wrap gap-x-8 gap-y-5 ${className}`}>{children}</dl>;
}

/**
 * One number with a hairline above and its label under it. The label comes first in the DOM (a term before its
 * definition) and shows under the number. A changing value cross-fades instead of counting.
 */
export function Stat({ value, label, delta, detail }:
  { value: ReactNode; label: string; delta?: ReactNode; detail?: ReactNode }) {
  const key = typeof value === "string" || typeof value === "number" ? value : undefined;
  return (
    <div className="flex min-w-0 flex-1 basis-36 flex-col border-t border-current/15 pt-3">
      <dt className="order-2 mt-1.5 text-[13px] leading-snug opacity-70">{label}{" "}</dt>
      <dd className="order-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span key={key} className="tabular text-[40px] font-light leading-none tracking-[-0.02em] motion-safe:animate-fade">
          {value}
        </span>
        {delta}
      </dd>
      {detail && <dd className="order-3 mt-0.5 text-[13px] leading-snug opacity-70">{detail}</dd>}
    </div>
  );
}
