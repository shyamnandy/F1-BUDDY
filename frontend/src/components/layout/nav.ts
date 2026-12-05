/**
 * The pages. Each link keeps the query string (race, persona, lap, drivers). `title` names the page for the tab and
 * screen readers; `subtitle` is the one line under a link in the top bar's menus. `group` puts a page in a menu
 * (spec §7.3): Overview · Analysis (Driver, Compare, Anomalies) · Pipeline (Replay, Admin) · Assistant.
 */
import type { IconName } from "./icons";

export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  title: string;
  subtitle: string;
  icon: IconName;
  group?: MenuLabel;
}

export type MenuLabel = "Analysis" | "Pipeline";

export const NAV: NavItem[] = [
  { to: "/", label: "Overview", end: true, title: "Race overview", subtitle: "The race at the current lap",
    icon: "overview" },
  { to: "/driver", label: "Driver", title: "Driver", subtitle: "One car's race", icon: "driver", group: "Analysis" },
  { to: "/compare", label: "Compare", title: "Compare", subtitle: "Two drivers, head to head", icon: "compare",
    group: "Analysis" },
  { to: "/anomalies", label: "Anomalies", title: "Anomalies", subtitle: "What the detector flagged",
    icon: "anomalies", group: "Analysis" },
  { to: "/assistant", label: "Assistant", title: "Assistant", subtitle: "Ask about the race", icon: "assistant" },
  { to: "/replay", label: "Replay", title: "Replay", subtitle: "The pipeline and the telemetry as it streamed", icon: "replay", group: "Pipeline" },
  { to: "/admin", label: "Admin", title: "Admin", subtitle: "Replay control", icon: "admin", group: "Pipeline" },
];

/** The page a path belongs to: the longest link that is the path or a parent of it ("/anomalies/abc" → Anomalies). */
export function pageMeta(pathname: string): NavItem {
  const matches = NAV.filter((item) =>
    item.to === "/" || pathname === item.to || pathname.startsWith(`${item.to}/`));
  return matches.reduce((best, item) => (item.to.length > best.to.length ? item : best), NAV[0]);
}

export type NavEntry = { kind: "link"; item: NavItem } | { kind: "menu"; label: MenuLabel; items: NavItem[] };

/** The top bar, left to right: Overview, the Analysis menu, the Pipeline menu, Assistant. */
export function navEntries(): NavEntry[] {
  const menu = (label: MenuLabel): NavEntry => ({ kind: "menu", label, items: NAV.filter((i) => i.group === label) });
  const link = (to: string): NavEntry => ({ kind: "link", item: NAV.find((i) => i.to === to)! });
  return [link("/"), menu("Analysis"), menu("Pipeline"), link("/assistant")];
}
