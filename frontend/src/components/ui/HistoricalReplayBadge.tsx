/**
 * The HISTORICAL REPLAY badge (spec §5.3; Global Constraint "always visible"): nothing on screen is live. The race
 * strip carries it, and so does the assistant while its drawer or sheet covers the strip.
 */
const BADGE = "shrink-0 rounded-md border border-accent-ink px-2 py-1 text-[11px] font-medium leading-none "
  + "tracking-[0.08em] text-accent-ink";

/** `className` places it (e.g. "ml-auto"); its look is fixed so every copy reads the same. */
export function HistoricalReplayBadge({ className }: { className?: string }) {
  return (
    <span title="Recorded race data replayed from OpenF1. Not live."
      className={className ? `${BADGE} ${className}` : BADGE}>
      HISTORICAL REPLAY
    </span>
  );
}
