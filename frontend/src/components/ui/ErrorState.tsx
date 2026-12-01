import { ApiError } from "../../api/client";

export const CONNECTION_HINT = "Couldn't reach the API. Check your connection and try again.";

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
          className="min-h-11 rounded-full bg-accent-fill px-4 text-[15px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Try again
        </button>
      )}
    </div>
  );
}
