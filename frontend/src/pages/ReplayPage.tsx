/** Replay page: the pipeline behind the stream (the four live tiles, then the run's detail) and one car's telemetry. */
import { ReplayStatusCard } from "../components/replay/ReplayStatusCard";
import { TelemetryCard } from "../components/replay/TelemetryCard";
import { StreamStrip } from "../components/stream/StreamStrip";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";

export function ReplayPage() {
  return (
    <>
      <Section index="01" eyebrow="The stream" title="Data as it arrives"
        lede="Producer to Kafka to consumer to database: what each stage is doing right now.">
        <Cell span="full"><StreamStrip /></Cell>
      </Section>
      <Section index="02" eyebrow="The run" title="Where the replay is">
        <Cell wide><ReplayStatusCard offerStart /></Cell>
      </Section>
      <Section index="03" eyebrow="One car" title="Telemetry as it streamed">
        <Cell wide><TelemetryCard /></Cell>
      </Section>
    </>
  );
}
