/** Pulsing placeholder; the status role announces loading once. */
export function Skeleton({ className = "", label = "Loading" }: { className?: string; label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`animate-pulse rounded-lg bg-seg motion-reduce:animate-none ${className}`}
    />
  );
}
