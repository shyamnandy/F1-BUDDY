/**
 * Shareable page state in the query string (spec §13): ?session=11377&lap=30&drivers=3,63.
 * Session and driver changes add a history entry (Back undoes them); lap scrubbing replaces it.
 */
import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";

const MAX_DRIVERS = 2;

/** A positive whole number, or undefined for anything else ("abc", "-4", "1.5", ""). */
function positiveInt(raw: string | null | undefined): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const n = Number(raw);
  return n > 0 && Number.isSafeInteger(n) ? n : undefined;
}

/** Valid, distinct car numbers in link order, keeping the newest two (a third drops the oldest). */
function parseDrivers(raw: string | null): number[] {
  const numbers = (raw ?? "").split(",").map(positiveInt).filter((n): n is number => n !== undefined);
  return [...new Set(numbers)].slice(-MAX_DRIVERS);
}

/**
 * Edits the current query string and navigates to it, keeping every other parameter (persona, theme).
 * Commas stay readable in shared links ("drivers=3,63", not "3%2C63"). It edits the query string as last
 * rendered, so make one change per event (setSession already clears the lap and drivers itself).
 */
export function useUpdateSearch() {
  const location = useLocation();
  const navigate = useNavigate();
  return useCallback((edit: (params: URLSearchParams) => void, options: { replace: boolean }) => {
    const params = new URLSearchParams(location.search);
    edit(params);
    const search = params.toString().replace(/%2C/gi, ",");
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "", hash: location.hash }, options);
  }, [location.pathname, location.search, location.hash, navigate]);
}

export interface UrlState {
  session?: number;
  lap?: number;
  drivers: number[];
  setSession(n: number): void;
  setLap(n?: number): void;
  toggleDriver(n: number): void;
  clearDrivers(): void;
}

export function useUrlState(): UrlState {
  const { search } = useLocation();
  const update = useUpdateSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const session = positiveInt(params.get("session"));
  const lap = positiveInt(params.get("lap"));
  const driversParam = params.get("drivers");
  const drivers = useMemo(() => parseDrivers(driversParam), [driversParam]);

  const setSession = useCallback((n: number) => update((p) => {
    p.set("session", String(n));
    p.delete("lap");  // laps and cars belong to the old session
    p.delete("drivers");
  }, { replace: false }), [update]);

  const setLap = useCallback((n?: number) => update((p) => {
    if (n === undefined) p.delete("lap");
    else p.set("lap", String(n));
  }, { replace: true }), [update]);

  const toggleDriver = useCallback((n: number) => update((p) => {
    const next = drivers.includes(n) ? drivers.filter((d) => d !== n) : [...drivers, n].slice(-MAX_DRIVERS);
    if (next.length) p.set("drivers", next.join(","));
    else p.delete("drivers");
  }, { replace: false }), [update, drivers]);

  const clearDrivers = useCallback(() => update((p) => { p.delete("drivers"); }, { replace: false }), [update]);

  return { session, lap, drivers, setSession, setLap, toggleDriver, clearDrivers };
}
