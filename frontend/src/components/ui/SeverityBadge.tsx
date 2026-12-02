import type { Severity } from "../../api/types";

const DOT: Record<Severity, string> = { high: "bg-red", medium: "bg-amber", low: "bg-muted" };
const WORD: Record<Severity, string> = { high: "High", medium: "Medium", low: "Low" };

/** A dot and the word: the colour never carries the severity alone. */
export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium">
      <span aria-hidden="true" className={`size-2 rounded-full ${DOT[severity]}`} />
      {WORD[severity]}
    </span>
  );
}
