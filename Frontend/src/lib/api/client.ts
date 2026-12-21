import axios, { AxiosError } from "axios";
import type { ApiFailure, PageMeta } from "./types";
import { mockAdapter } from "@/mock/adapter";

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api/v1";

const TOKEN_KEY = "fixpulse.token";

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: token lives for this tab only */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

/**
 * One axios instance for the whole app.
 * With VITE_USE_MOCK=true the requests never leave the browser: the mock adapter
 * answers them using the same URLs, rules and JSON shapes as the real backend.
 * Switching to the real API is just VITE_USE_MOCK=false.
 */
export const http = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  ...(USE_MOCK ? { adapter: mockAdapter } : {}),
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Fired when the backend says our token is no longer valid. AuthProvider listens. */
export const SESSION_EXPIRED_EVENT = "fixpulse:session-expired";

http.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ApiFailure>) => {
    const status = error.response?.status;
    const url = error.config?.url ?? "";
    if (status === 401 && tokenStore.get() && !url.includes("/auth/login")) {
      tokenStore.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(toApiError(error));
  },
);

export class ApiError extends Error {
  status: number;
  details: { field: string; message: string }[];
  constructor(status: number, message: string, details: { field: string; message: string }[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
  /** Field-level messages from a 400 "Validation failed." response, keyed by field name. */
  fieldErrors(): Record<string, string> {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

function toApiError(error: AxiosError<ApiFailure>): ApiError {
  if (error.response) {
    const body = error.response.data;
    return new ApiError(
      error.response.status,
      body?.message ?? `Request failed with status ${error.response.status}`,
      body?.details ?? [],
    );
  }
  return new ApiError(0, "Can't reach the server. Check that the backend is running and try again.");
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

/** Backends sometimes name it totalPage; normalise to totalPages. */
export function normaliseMeta(meta: unknown): PageMeta {
  const m = (meta ?? {}) as Partial<PageMeta> & { totalPage?: number };
  return {
    page: m.page ?? 1,
    limit: m.limit ?? 10,
    total: m.total ?? 0,
    totalPages: m.totalPages ?? m.totalPage ?? 1,
  };
}
