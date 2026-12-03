/** One anomaly (phase 8 remaining pages): its explanation and context, and the speed trace it was found in. */
import { Link, useLocation, useParams } from "react-router";

import { ApiError } from "../api/client";
import { AnomalyDetailCard } from "../components/anomalies/AnomalyDetailCard";
import { AnomalySegmentCard } from "../components/anomalies/AnomalySegmentCard";
import { Cell } from "../components/ui/Cell";
import { useAnomaly } from "../hooks/queries";

export function AnomalyPage() {
  const { id = "" } = useParams();
  const { search } = useLocation();
  const anomaly = useAnomaly(id);
  const gone = anomaly.error instanceof ApiError && anomaly.error.status === 404;
  return (
    <>
      <p className="col-span-full">
        <Link to={{ pathname: "/anomalies", search }}
          className="inline-flex min-h-10 items-center text-[14px] font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          All anomalies
        </Link>
      </p>
      <Cell wide><AnomalyDetailCard id={id} /></Cell>
      {!gone && <Cell wide><AnomalySegmentCard id={id} /></Cell>}
    </>
  );
}
