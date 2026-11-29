// VITE_API_BASE_URL is the only build-time variable (spec §13).
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

type Params = Record<string, string | number | null | undefined>;

/** GET a JSON resource; errors carry the API's envelope message ({"error": {"code", "message"}}). */
export async function apiGet<T>(path: string, params: Params = {}): Promise<T> {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  const response = await fetch(url);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.code ?? "http_error",
      body?.error?.message ?? `The API answered ${response.status}.`);
  }
  return body as T;
}
