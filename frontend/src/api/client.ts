// VITE_API_BASE_URL is the only build-time variable (spec §13).
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

type Params = Record<string, string | number | null | undefined>;

/** The JSON body, or an ApiError carrying the API's envelope message ({"error": {"code", "message"}}). */
async function readBody<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.code ?? "http_error",
      body?.error?.message ?? `The API answered ${response.status}.`);
  }
  return body as T;
}

/** GET a JSON resource. A request that never reaches the API rejects with fetch's TypeError, not an ApiError. */
export async function apiGet<T>(path: string, params: Params = {}): Promise<T> {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return readBody<T>(await fetch(url));
}

/** POST a JSON body; errors are handled as in apiGet. */
export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(new URL(path, BASE_URL), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return readBody<T>(response);
}
