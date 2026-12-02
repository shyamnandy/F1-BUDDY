/**
 * Gemini relay (a Vercel Function, pinned to a US region in vercel.json).
 *
 * Why: Google geolocates the IP address that calls the Gemini API. It refuses most calls from the Render server in
 * Singapore with "User location is not supported", although Singapore is a supported country (Render's outbound
 * addresses are mislabelled). The backend can send its Gemini requests here instead (GEMINI_BASE_URL); this function
 * forwards them unchanged to Google from the US. Everything else stays on Render, next to the database.
 *
 * It is not an open proxy:
 * - it needs the shared secret header (GEMINI_RELAY_SECRET, set on Vercel and on Render);
 * - it only reaches generativelanguage.googleapis.com, and only API version paths;
 * - it forwards only the headers Google needs (the caller's own API key among them).
 */

const UPSTREAM = "https://generativelanguage.googleapis.com/";
const API_PATH = /^v1(?:alpha|beta)?\/[A-Za-z0-9._:/-]+$/;
const FORWARDED_HEADERS = ["content-type", "accept", "x-goog-api-key", "x-goog-api-client"];

/** Google's error shape, so the SDK on the other side classifies relay errors like any API error. */
function failure(code: number, status: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, status, message } }),
    { status: code, headers: { "content-type": "application/json" } });
}

/** Constant-time comparison: a wrong secret takes as long to refuse as an almost right one. */
function sameSecret(given: string, expected: string): boolean {
  let diff = given.length ^ expected.length;
  for (let i = 0; i < expected.length; i += 1) diff |= (given.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function relay(request: Request, secret: string | undefined,
  fetchImpl: typeof fetch = fetch): Promise<Response> {
  if (!secret) return failure(503, "UNAVAILABLE", "The Gemini relay isn't configured (GEMINI_RELAY_SECRET).");
  if (!sameSecret(request.headers.get("x-relay-secret") ?? "", secret)) {
    return failure(403, "PERMISSION_DENIED", "Wrong or missing relay secret.");
  }
  const url = new URL(request.url);
  const path = url.searchParams.get("path") ?? "";
  if (!API_PATH.test(path) || path.split("/").includes("..")) {
    return failure(400, "INVALID_ARGUMENT", "The relay only forwards Gemini API paths.");
  }
  url.searchParams.delete("path");
  const query = url.searchParams.toString();
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const upstream = await fetchImpl(`${UPSTREAM}${path}${query ? `?${query}` : ""}`, {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : await request.arrayBuffer(),
  });
  return new Response(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
}

/** Vercel's Node.js runtime with the Web signature. No @types/node in this project, hence the cast for env. */
const env = (): Record<string, string | undefined> =>
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

export function POST(request: Request): Promise<Response> {
  return relay(request, env().GEMINI_RELAY_SECRET);
}

export function GET(request: Request): Promise<Response> {
  return relay(request, env().GEMINI_RELAY_SECRET);
}
