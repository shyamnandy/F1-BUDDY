/**
 * One anomaly (phase 8 remaining pages): its explanation and context, and the speed trace it was found in. In Live
 * mode an anomaly from a lap after the one on screen (a link from later in the race) is locked.
 */
import { Link, useLocation, useParams } from "react-router";

import { ApiError } from "../api/client";
import { AnomalyDetailCard } from "../components/anomalies/AnomalyDetailCard";
import { AnomalySegmentCard } from "../components/anomalies/AnomalySegmentCard";
import { Cell } from "../components/ui/Cell";
import { LockedCard } from "../components/ui/LockedCard";
import { useAnomaly } from "../hooks/queries";
import { useCut } from "../state/view";

export function AnomalyPage() {
  const { id = "" } = useParams();
  const { search } = useLocation();
  const anomaly = useAnomaly(id);
  const gone = anomaly.error instanceof ApiError && anomaly.error.status === 404;
  const { cutoff, locked } = useCut();
  // Still waiting for the lap on screen counts as later: nothing from the future shows, even for a moment.
  const lap = anomaly.data?.lap_number;
  const later = locked && (cutoff === undefined || (lap != null && lap > cutoff));
  return (
    <>
      <p className="col-span-full">
        <Link to={{ pathname: "/anomalies", search }}
          className="inline-flex min-h-10 items-center text-[14px] font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          All anomalies
        </Link>
      </p>
      {later ? <Cell wide><LockedCard title="Anomaly" /></Cell> : (
        <>
          <Cell wide><AnomalyDetailCard id={id} /></Cell>
          {!gone && <Cell wide><AnomalySegmentCard id={id} /></Cell>}
        </>
      )}
    </>
  );
}
