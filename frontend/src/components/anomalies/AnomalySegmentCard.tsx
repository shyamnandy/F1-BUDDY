/** The stretch of lap an anomaly covers: the car's speed against its own baseline, over distance. */
import { ApiError } from "../../api/client";
import { useAnomaly, useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { teamColour } from "../../utils/format";
import { StackedChart } from "../charts/StackedChart";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

export function AnomalySegmentCard({ id }: { id: string }) {
  const { sessionKey } = useDashboard();
  const roster = useDrivers(sessionKey).data;
  const anomaly = useAnomaly(id);
  const a = anomaly.data;
  const segment = a?.context.segment;

  let body;
  if (anomaly.isError) {
    const error = anomaly.error;
    body = <ErrorState error={error} onRetry={error instanceof ApiError ? undefined : () => void anomaly.refetch()} />;
  } else if (!a) {
    body = <Skeleton className="h-52" label="Loading the speed trace" />;
  } else if (!segment || segment.distance_m.length === 0) {
    body = <EmptyState title="This anomaly type has no speed trace; it's measured over the whole lap." />;
  } else {
    const colour = teamColour(roster?.find((d) => d.driver_number === a.driver_number)?.team_colour);
    const who = a.acronym ?? String(a.driver_number);
    body = (
      <StackedChart label={`Speed against the baseline: ${who}${a.lap_number === null ? "" : ` on lap ${a.lap_number}`} over distance`}
        x={segment.distance_m} xUnit="m"
        panels={[{
          id: "speed", label: "Speed", unit: "km/h", height: 200,
          series: [
            { key: "observed", label: "Observed", colour, values: segment.observed_kmh },
            { key: "baseline", label: "Baseline", colour: teamColour(null), dashed: true, values: segment.baseline_kmh },
          ],
        }]} />
    );
  }
  return (
    <Card title="Speed against the baseline" subtitle="The car's speed through the stretch, against its own usual speed"
      provenance={<Badge tone="approximate">Distance from integrated speed, ±~22 m</Badge>} className="min-w-0">
      {body}
    </Card>
  );
}
