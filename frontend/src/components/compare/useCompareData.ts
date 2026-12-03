import { usePace, useRaceProgress, useResults } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";

/**
 * What the head-to-head and the numbers card read: the result (the whole race only), the pace table and the race
 * progress, and in Live mode the running order, all up to the lap on screen. `error` is the first failed request.
 */
export function useCompareData() {
  const { sessionKey, state } = useDashboard();
  const { locked, cutoff } = useCut();
  const results = useResults(locked ? undefined : sessionKey);
  const pace = usePace(sessionKey, cutoff);
  const progress = useRaceProgress(sessionKey);
  const queries = [...(locked ? [] : [results]), pace, progress];
  const failed = queries.find((q) => q.isError);
  const waiting = queries.some((q) => q.data === undefined);
  return {
    error: failed?.error, retry: failed?.refetch, waiting: waiting && !failed,
    data: {
      results: results.data, pace: pace.data, progress: progress.data, cutoff,
      order: locked ? state.data?.order : undefined,
    },
  };
}
