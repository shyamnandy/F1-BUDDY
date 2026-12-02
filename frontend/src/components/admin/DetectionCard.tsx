/** Anomaly detection (admin): run it for the dashboard's session and watch the latest run. */
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError, apiPost } from "../../api/client";
import { useAnomalies, useSessions } from "../../hooks/queries";
import { useAdmin } from "../../state/admin";
import { useDashboard } from "../../state/dashboard";
import { sessionLabel } from "../../utils/labels";
import { RunStatusLine } from "../anomalies/RunStatusLine";
import { Card } from "../ui/Card";
import { CONNECTION_HINT } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { PRIMARY } from "./styles";

const LATEST = { types: [], severities: [], order: "time", limit: 1, offset: 0 } as const;

export function DetectionCard() {
  const { call } = useAdmin();
  const { sessionKey } = useDashboard();
  const sessions = useSessions();
  const anomalies = useAnomalies(sessionKey, { ...LATEST, types: [], severities: [] });
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const session = sessions.data?.items.find((s) => s.session_key === sessionKey);
  const label = session ? sessionLabel(session) : sessionKey === undefined ? "this session" : `session ${sessionKey}`;
  const running = anomalies.data?.latest_run?.status === "RUNNING";

  const run = async () => {
    setPending(true);
    setMessage(null);
    try {
      await call((token) => apiPost("/api/admin/anomalies/run", { session_key: sessionKey }, token));
      await queryClient.invalidateQueries({ queryKey: ["anomalies"] });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;  // signed out: the login form says why
      setMessage(e instanceof ApiError && e.code === "detection_running"
        ? "A detection run is already in progress."
        : e instanceof ApiError ? e.message : CONNECTION_HINT);
    } finally {
      setPending(false);
    }
  };

  return (
    <Card title="Anomaly detection" className="min-w-0">
      {anomalies.data ? <RunStatusLine list={anomalies.data} />
        : anomalies.isError ? (
          <p role="alert" className="mb-3 text-[14px] text-red">
            {anomalies.error instanceof ApiError ? anomalies.error.message : CONNECTION_HINT}
            {" "}The latest run couldn't be checked, so detection can't be started from here.
          </p>
        ) : sessionKey !== undefined && <Skeleton className="mb-3 h-5" label="Loading the latest detection run" />}
      <button type="button" disabled={pending || running || !anomalies.data} onClick={() => void run()}
        className={PRIMARY}>
        {`Run detection for ${label}`}
      </button>
      {running && <p className="mt-2 text-[13px] text-muted">A run is in progress, so the button is off until it finishes.</p>}
      {message && <p role="alert" className="mt-2 text-[14px] text-red">{message}</p>}
    </Card>
  );
}
