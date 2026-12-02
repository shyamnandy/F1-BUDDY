import type { OrderEntry } from "../../api/types";

/**
 * Why a car has no trace for this lap. The order lists only cars with a timed lap, so a car missing from it (it
 * never started, or stopped before completing one) has no lap here at all; a retired car didn't complete this one;
 * any other car isn't there yet (lapped, or its lap isn't stored yet).
 */
export function missedLap(row: OrderEntry | undefined, acronym: string, lap: number): string {
  if (!row) return `${acronym} has no lap ${lap} in the data.`;
  return row.retired ? `${acronym} didn't complete lap ${lap}.` : `${acronym} hasn't completed lap ${lap} yet.`;
}
