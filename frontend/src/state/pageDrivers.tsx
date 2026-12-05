/**
 * Each page keeps its own drivers. The link's `drivers` belongs to the page it is on: picking RUS on the Driver page
 * doesn't highlight RUS on the Overview, Compare or Replay. This remembers each page's last pick for the visit, and
 * builds the sidebar's links from it: the race, persona, theme and lap travel with you, the drivers stay where they
 * were picked and are back when you return. A link that means to hand a car over (a row's "see this driver") still
 * sets `drivers` itself.
 */
import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

type Memory = Readonly<Record<string, string>>;

const PageDrivers = createContext<Memory>({});

/** "/anomalies/42" and "/anomalies" are one page; "/" is the Overview. */
export const pageOf = (pathname: string): string => `/${pathname.split("/")[1] ?? ""}`;

/** The current query string with `drivers` set to the target page's own pick (or removed). Commas stay readable. */
export function searchFor(search: string, drivers: string | undefined): string {
  const params = new URLSearchParams(search);
  if (drivers) params.set("drivers", drivers);
  else params.delete("drivers");
  const out = params.toString().replace(/%2C/gi, ",");
  return out ? `?${out}` : "";
}

export function PageDriversProvider({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const page = pageOf(pathname);
  const drivers = new URLSearchParams(search).get("drivers") ?? "";
  const [memory, setMemory] = useState<Memory>({});
  // Remember this page's pick as the link changes (adjusting state while rendering: no effect, no extra paint).
  if ((memory[page] ?? "") !== drivers) setMemory({ ...memory, [page]: drivers });
  return <PageDrivers.Provider value={memory}>{children}</PageDrivers.Provider>;
}

/** The query string for a link to page `to`: this link's, with that page's own drivers. */
export function usePageSearch(): (to: string) => string {
  const { pathname, search } = useLocation();
  const memory = useContext(PageDrivers);
  return useCallback((to: string) => {
    if (pageOf(to) === pageOf(pathname)) return search;
    return searchFor(search, memory[pageOf(to)]);
  }, [memory, pathname, search]);
}
