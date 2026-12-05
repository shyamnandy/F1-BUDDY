import { ApiError } from "../../api/client";

export const CONNECTION_HINT = "Couldn't reach the API. Check your connection and try again.";

/** The "Try again" button's look. */
export const RETRY_BUTTON = "min-h-11 rounded-full bg-accent-fill px-4 text-[15px] font-medium text-on-accent "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 "
  + "focus-visible:ring-offset-bg";

/** The API's own message when there is one; anything else (network errors) gets the connection hint. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof ApiError ? error.message : CONNECTION_HINT;
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-line bg-card p-4 text-fg">
      <p className="text-[15px]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={RETRY_BUTTON}
        >
          Try again
        </button>
      )}
    </div>
  );
}

/** A lost connection or a server error (a cold-starting host answers 502/503) may clear on a retry; an API answer below 500 won't. */
export function retryFor(q: { error: unknown; refetch(): unknown }): (() => void) | undefined {
  return q.error instanceof ApiError && q.error.status < 500 ? undefined : () => void q.refetch();
}
