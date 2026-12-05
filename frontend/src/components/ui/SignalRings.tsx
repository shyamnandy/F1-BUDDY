/**
 * Thin concentric rings around a point (spec §7.2): the stream made visible. Decorative only. They swell and fade
 * outward while `active` (a replay is playing and followed) and only for people who haven't asked for reduced
 * motion; otherwise they sit still, faint.
 */
const RADII = [6, 10, 14, 18];

export function SignalRings({ active, className = "" }: { active: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" className={`pointer-events-none ${className}`}>
      {RADII.map((r, i) => (
        <circle key={r} cx="20" cy="20" r={r} strokeWidth={1} vectorEffect="non-scaling-stroke"
          className={active ? "stroke-ring opacity-0 motion-safe:animate-ring" : "stroke-ring"}
          style={{
            transformBox: "fill-box", transformOrigin: "center",
            ...(active ? { animationDelay: `${i * 0.6}s` } : { opacity: 0.32 - i * 0.07 }),
          }} />
      ))}
    </svg>
  );
}
