import { useId } from "react";

/**
 * F1 Buddy's mark: a liquid-chrome side-on car (our own drawing, no team shapes) that sits on the dark sidebar.
 * `tight` crops the empty margins so the car fills the width in the 72 px rail. Gradient ids are unique per copy
 * (the drawer and the rail can both be mounted).
 */
export function F1Logo({ className = "w-36 h-auto", tight = false }: { className?: string; tight?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const body = `chromeBody${uid}`;
  const edge = `cyanEdge${uid}`;
  const glow = `chromeGlow${uid}`;
  return (
    <svg viewBox={tight ? "14 22 320 72" : "0 0 360 110"} fill="none" xmlns="http://www.w3.org/2000/svg"
      className={`overflow-visible ${className}`} role="img" aria-label="F1 Buddy">
      <defs>
        <linearGradient id={body} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="22%" stopColor="#94A3B8" />
          <stop offset="48%" stopColor="#F8FAFC" />
          <stop offset="72%" stopColor="#475569" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={edge} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#E0F2FE" stopOpacity="1" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.8" />
        </linearGradient>
        <filter id={glow} x="-15%" y="-25%" width="130%" height="150%">
          <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#38BDF8" floodOpacity="0.45" />
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.85" />
        </filter>
      </defs>
      <g filter={`url(#${glow})`}>
        <path d="M292 38 L322 36 L326 44 L318 68 L294 68 L298 52 Z" fill={`url(#${body})`} stroke={`url(#${edge})`}
          strokeWidth="1.2" />
        <path d="M294 42 L320 40" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M115 62 C132 52, 152 48, 175 46 L186 30 L204 30 L206 38 C232 42, 262 52, 294 56 L290 74 L110 76 Z"
          fill={`url(#${body})`} stroke={`url(#${edge})`} strokeWidth="1.2" />
        <path d="M126 55 C136 42, 158 41, 172 48 L166 52 C154 47, 140 48, 132 57 Z" fill="#E2E8F0" stroke="#38BDF8"
          strokeWidth="0.9" />
        <path d="M158 66 C188 58, 224 60, 266 67 C225 71, 186 72, 152 72 Z" fill="#0F172A" opacity="0.75" />
        <path d="M156 66 C190 57, 226 59, 268 67" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M28 73 L64 62 L116 58 L112 76 L26 77 Z" fill={`url(#${body})`} stroke={`url(#${edge})`}
          strokeWidth="1.2" />
        <path d="M22 76 L62 72 L64 78 L20 79 Z" fill="#F8FAFC" stroke="#38BDF8" strokeWidth="1" />
        <path d="M108 77 L288 77" stroke={`url(#${edge})`} strokeWidth="2" strokeLinecap="round" />
        <circle cx="84" cy="68" r="19" fill="#090D16" stroke={`url(#${body})`} strokeWidth="4.5" />
        <circle cx="84" cy="68" r="13.5" fill="none" stroke={`url(#${edge})`} strokeWidth="1.2" />
        <circle cx="84" cy="68" r="7" fill={`url(#${body})`} />
        <circle cx="272" cy="66" r="21" fill="#090D16" stroke={`url(#${body})`} strokeWidth="5" />
        <circle cx="272" cy="66" r="15" fill="none" stroke={`url(#${edge})`} strokeWidth="1.3" />
        <circle cx="272" cy="66" r="8" fill={`url(#${body})`} />
      </g>
    </svg>
  );
}
