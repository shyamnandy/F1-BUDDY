/**
 * Linked selection (phase 8 slice 2A): a takeaway or story moment names a lap and cars; following it moves the
 * whole dashboard there. Evidence from the API is never trusted blindly: a lap beyond the race is clamped and a
 * car that isn't in this session is dropped.
 */
import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

import type { Evidence } from "../api/types";
import { useDrivers } from "../hooks/queries";
import { useDashboard } from "./dashboard";
import { useUpdateSearch } from "./urlState";

const MAX_DRIVERS = 2;

export function useEvidence(): (evidence: Evidence) => void {
  const { sessionKey, session } = useDashboard();
  const roster = useDrivers(sessionKey).data;
  const totalLaps = session.data?.laps ?? undefined;
  const update = useUpdateSearch();
  const navigate = useNavigate();
  const location = useLocation();

  // One edit, so the lap and cars land in a single history entry. Anomaly evidence also opens that anomaly's page.
  return useCallback((evidence) => {
    const lap = evidence.lap === null ? undefined
      : Math.max(1, totalLaps ? Math.min(evidence.lap, totalLaps) : evidence.lap);
    const known = new Set(roster?.map((d) => d.driver_number));
    const drivers = evidence.drivers.filter((n) => known.has(n)).slice(0, MAX_DRIVERS);
    const edit = (p: URLSearchParams) => {
      if (lap !== undefined) p.set("lap", String(lap));
      if (drivers.length) p.set("drivers", drivers.join(","));
    };
    if (evidence.kind === "anomaly" && evidence.anomaly_id) {
      const params = new URLSearchParams(location.search);
      edit(params);
      const search = params.toString().replace(/%2C/gi, ",");
      navigate({ pathname: `/anomalies/${evidence.anomaly_id}`, search: search ? `?${search}` : "" }, { replace: false });
      return;
    }
    update(edit, { replace: false });
  }, [roster, totalLaps, update, navigate, location.search]);
}
