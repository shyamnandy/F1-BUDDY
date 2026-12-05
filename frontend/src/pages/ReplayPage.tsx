/** Replay page: the pipeline behind the stream (the four live tiles, then the run's detail) and one car's telemetry. */
import { ReplayStatusCard } from "../components/replay/ReplayStatusCard";
import { TelemetryCard } from "../components/replay/TelemetryCard";
import { StreamStrip } from "../components/stream/StreamStrip";
import { Cell } from "../components/ui/Cell";

export function ReplayPage() {
  return (
    <>
      <Cell span="full"><StreamStrip /></Cell>
      <Cell wide><ReplayStatusCard offerStart /></Cell>
      <Cell wide><TelemetryCard /></Cell>
    </>
  );
}
