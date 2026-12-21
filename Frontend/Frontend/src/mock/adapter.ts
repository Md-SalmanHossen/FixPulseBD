// An axios adapter: requests are answered in the browser instead of over the network.
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { dispatch } from "./routes";
import { buildSeed } from "./seed";
import { clearDb, loadDb, setDb } from "./store";

function db() {
  return loadDb() ?? (setDb(buildSeed()), loadDb()!);
}

/** Wipe every change made during the demo and go back to the seed data. */
export function resetMockData() {
  clearDb();
  setDb(buildSeed());
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const mockAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? "get").toUpperCase();
  // config.url is relative to baseURL ("/bookings"), or absolute if a caller passed a full URL.
  const full = new URL(config.url ?? "/", "http://mock.local/");
  let path = full.pathname.replace(/^\/api\/v1/, "");
  if (!path.startsWith("/")) path = "/" + path;
  path = path.replace(/\/$/, "") || "/";

  const query: Record<string, string> = {};
  full.searchParams.forEach((v, k) => (query[k] = v));
  Object.entries((config.params ?? {}) as Record<string, unknown>).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") query[k] = String(v);
  });

  let body: Record<string, unknown> = {};
  if (config.data) {
    try {
      body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    } catch {
      body = {};
    }
  }
  const headers = AxiosHeaders.from(config.headers);
  const auth = headers.get("Authorization")?.toString();

  await wait(method === "GET" ? 220 + Math.random() * 200 : 380 + Math.random() * 260);

  const result = dispatch(db(), method, path, query, body, auth);
  const response: AxiosResponse = {
    // Serialise like a real network response, so the UI never shares objects with the mock database.
    data: JSON.parse(JSON.stringify(result.body)),
    status: result.status,
    statusText: String(result.status),
    headers: {},
    config,
  };
  if (result.status >= 400) {
    throw new AxiosError(
      (result.body as { message?: string }).message ?? "Request failed",
      result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      null,
      response,
    );
  }
  return response;
};
