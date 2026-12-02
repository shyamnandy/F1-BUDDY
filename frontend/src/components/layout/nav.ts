/** The page links in the header, in order. Each keeps the query string (race, persona, lap, drivers). */
export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

export const NAV: NavItem[] = [
  { to: "/", label: "Overview", end: true },
  { to: "/driver", label: "Driver" },
  { to: "/compare", label: "Compare" },
  { to: "/anomalies", label: "Anomalies" },
  { to: "/replay", label: "Replay" },
  { to: "/assistant", label: "Assistant" },
  { to: "/admin", label: "Admin" },
];
