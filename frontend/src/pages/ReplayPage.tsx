/** Replay / Telemetry page (phase 8 remaining pages): the pipeline behind the replay, and one car's telemetry. */
import { ReplayStatusCard } from "../components/replay/ReplayStatusCard";
import { TelemetryCard } from "../components/replay/TelemetryCard";
import { Cell } from "../components/ui/Cell";

export function ReplayPage() {
  return (
    <>
      <Cell wide><ReplayStatusCard /></Cell>
      <Cell wide><TelemetryCard /></Cell>
    </>
  );
}
