/** The sidebar's page icons: 24×24 stroke drawings in the text colour, hidden from screen readers (the label names it). */
export type IconName = "overview" | "driver" | "compare" | "anomalies" | "replay" | "assistant" | "admin" | "menu";

const PATHS: Record<IconName, React.ReactNode> = {
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="9" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
      <rect x="3.5" y="15.5" width="7" height="5" rx="1.5" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />
    </>
  ),
  // A helmet, visor to the right.
  driver: (
    <>
      <path d="M4 16.5a8 8 0 0 1 16-1.5v3.5H6.5A2.5 2.5 0 0 1 4 16z" />
      <path d="M12.5 11.5H20" />
    </>
  ),
  compare: (
    <>
      <path d="M12 3.5v17" />
      <path d="M8.5 8H3.5m0 0 2.5-2.5M3.5 8l2.5 2.5" />
      <path d="M15.5 16h5m0 0-2.5-2.5m2.5 2.5-2.5 2.5" />
    </>
  ),
  anomalies: (
    <>
      <path d="M10.3 4.2 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5v4M12 17h.01" />
    </>
  ),
  replay: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
      <path d="M3.5 3.5V8H8" />
      <path d="m10.5 9 4.5 3-4.5 3z" />
    </>
  ),
  assistant: (
    <path d="M12 3.5c.5 3.9 2.6 6 6.5 6.5-3.9.5-6 2.6-6.5 6.5-.5-3.9-2.6-6-6.5-6.5 3.9-.5 6-2.6 6.5-6.5zM18.5 16v4M16.5 18h4" />
  ),
  admin: (
    <>
      <path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1" />
      <circle cx="15" cy="6.5" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17.5" r="2" />
    </>
  ),
  menu: <path d="M4 6.5h16M4 12h16M4 17.5h16" />,
};

export function NavIcon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      {PATHS[name]}
    </svg>
  );
}
