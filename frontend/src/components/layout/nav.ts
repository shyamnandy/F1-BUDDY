/**
 * The pages, in sidebar order. Each link keeps the query string (race, persona, lap, drivers). `title` and
 * `subtitle` head the page in the top bar; Admin sits at the bottom of the sidebar.
 */
import type { IconName } from "./icons";

export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  title: string;
  subtitle: string;
  icon: IconName;
  bottom?: boolean;
}

export const NAV: NavItem[] = [
  { to: "/", label: "Overview", end: true, title: "Race overview", subtitle: "The race at the current lap",
    icon: "overview" },
  { to: "/driver", label: "Driver", title: "Driver", subtitle: "One car's race", icon: "driver" },
  { to: "/compare", label: "Compare", title: "Compare", subtitle: "Two drivers, head to head", icon: "compare" },
  { to: "/anomalies", label: "Anomalies", title: "Anomalies", subtitle: "What the detector flagged",
    icon: "anomalies" },
  { to: "/assistant", label: "Assistant", title: "Assistant", subtitle: "Ask about the race", icon: "assistant" },
  { to: "/replay", label: "Replay", title: "Replay", subtitle: "The pipeline and the telemetry as it streamed", icon: "replay", bottom: true },
  { to: "/admin", label: "Admin", title: "Admin", subtitle: "Replay control", icon: "admin", bottom: true },
];

/** The page a path belongs to: the longest link that is the path or a parent of it ("/anomalies/abc" → Anomalies). */
export function pageMeta(pathname: string): NavItem {
  const matches = NAV.filter((item) =>
    item.to === "/" || pathname === item.to || pathname.startsWith(`${item.to}/`));
  return matches.reduce((best, item) => (item.to.length > best.to.length ? item : best), NAV[0]);
}
