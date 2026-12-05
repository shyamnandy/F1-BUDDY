/** Anomalies (redesign §7.5): one section, the detector's findings for the race, filtered by driver, lap, type and severity. */
import { AnomalyFilters } from "../components/anomalies/AnomalyFilters";
import { AnomalyListCard } from "../components/anomalies/AnomalyListCard";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";

export function AnomaliesPage() {
  return (
    <Section index="01" eyebrow="Detection" title="What the detector flagged"
      lede="Moments where a car's telemetry broke from its own pattern, strongest first.">
      <Cell wide><AnomalyFilters /></Cell>
      <Cell wide><AnomalyListCard /></Cell>
    </Section>
  );
}
