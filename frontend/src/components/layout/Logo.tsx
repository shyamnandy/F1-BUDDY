/**
 * F1 Buddy's mark: a rounded tile in the accent holding a speed trace that brakes into a corner, climbs out and
 * ends in a live dot. Our own drawing (no F1 or team shapes); the same drawing is the favicon in index.html.
 */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="8" fill="var(--accent-fill)" />
      <polyline points="5,11 11,11 14.5,21.5 18,21.5 22.5,12" fill="none" stroke="#fff" strokeWidth="2.6"
        strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="25.5" cy="9.5" r="2.6" fill="#fff" />
    </svg>
  );
}

/** The mark and the wordmark; `wordmarkClass` can hide the words visually (the 72 px rail). */
export function Logo({ wordmarkClass = "" }: { wordmarkClass?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className={`text-[17px] font-bold tracking-tight text-fg ${wordmarkClass}`}>F1 Buddy</span>
    </span>
  );
}
