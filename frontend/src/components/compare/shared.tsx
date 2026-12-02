import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { ApiError } from "../../api/client";
import type { Comparison } from "../../api/types";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

/** What every comparison card is told: the two cars (A is the reference) and the one shared request. */
export interface CompareProps {
  query: UseQueryResult<Comparison>;
  /** False while the laps to compare aren't known yet (a lap-based mode before the dashboard has a lap). */
  ready: boolean;
  a: { car: number; acronym: string; colour: string };
  b: { car: number; acronym: string; colour: string };
}

/** The laps the comparison used, once each (the same lap number twice is one lap). */
export function lapsOf(data: Comparison | undefined): number[] | undefined {
  return data ? [...new Set([data.laps.a.lap_number, data.laps.b.lap_number])] : undefined;
}

/**
 * The card body for one comparison request: skeleton, nothing-to-show (the API refused these settings), a retryable
 * error for a lost connection, or the data. The previous answer stays only while it is for these two cars.
 */
export function CompareBody({ props, height, children }: {
  props: CompareProps; height: string; children: (data: Comparison) => ReactNode;
}) {
  const { query, ready, a, b } = props;
  const data = query.data;
  const current = data !== undefined && data.laps.a.driver_number === a.car && data.laps.b.driver_number === b.car;
  if (!ready) return <EmptyState title="No comparison to show." >Choose the laps to compare.</EmptyState>;
  if (query.isError && !(query.error instanceof ApiError)) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  if (query.isError) return <EmptyState title="No comparison to show." />;
  if (!current) return <Skeleton className={height} label="Loading the comparison" />;
  return (
    <div aria-busy={query.isPlaceholderData} className={query.isPlaceholderData ? "opacity-60" : ""}>
      {children(data)}
    </div>
  );
}

export const kmRange = (start: number, end: number): string =>
  `${(start / 1000).toFixed(1)}–${(end / 1000).toFixed(1)} km`;
