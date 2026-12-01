/**
 * When a failed query is worth asking again (spec §5.4, §8: a free-tier backend that may be waking up). A lost
 * connection or a server error (5xx) may pass, so it gets two more tries; an API answer below 500 (404, 422, 429)
 * would only repeat itself, and on a 0.1-CPU host every repeat costs.
 */
import { ApiError } from "./client";

const MAX_RETRIES = 2;

/** TanStack Query's `retry` predicate: `failureCount` is 0 at the first failure. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) return false;
  return failureCount < MAX_RETRIES;
}
