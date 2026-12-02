/** Anomalies (phase 8 remaining pages): the detector's findings for the race, filtered by driver, lap, type and severity. */
import { AnomalyFilters } from "../components/anomalies/AnomalyFilters";
import { AnomalyListCard } from "../components/anomalies/AnomalyListCard";
import { Cell } from "../components/ui/Cell";

export function AnomaliesPage() {
  return (
    <>
      <Cell wide><AnomalyFilters /></Cell>
      <Cell wide><AnomalyListCard /></Cell>
    </>
  );
}
