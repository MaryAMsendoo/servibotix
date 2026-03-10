// All API calls go through the Next.js proxy at /api/proxy, which:
//  1. Reads the HttpOnly access_token cookie and attaches it as Bearer
//  2. Forwards the request to the real backend (API_BASE_URL, server-side env only)
//  3. Returns the backend response verbatim
//
// Token storage is entirely server-side (HttpOnly cookies).
// The browser never touches raw JWT values.

// ─── Refresh queue ────────────────────────────────────────────────────────────

type PendingCallback = () => void;

let isRefreshing = false;
let pendingQueue: PendingCallback[] = [];

function processQueue(): void {
  pendingQueue.forEach((cb) => cb());
  pendingQueue = [];
}

// ─── Unauthenticated handler ──────────────────────────────────────────────────
// Registered by AuthContext so the client can trigger logout on session expiry

let onUnauthenticated: (() => void) | null = null;

export function registerUnauthenticatedHandler(fn: () => void): void {
  onUnauthenticated = fn;
}

// ─── Error type ───────────────────────────────────────────────────────────────

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "ApiError";
  }
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

interface FetchOptions extends RequestInit {
  /** No-op — kept for backwards compatibility. Auth is handled server-side via cookies. */
  skipAuth?: boolean;
}

const PROXY_BASE = "/api/proxy";

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { skipAuth: _skipAuth, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  const url = `${PROXY_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  const makeRequest = (): Promise<Response> =>
    fetch(url, {
      ...fetchOptions,
      headers,
      credentials: "include", // send HttpOnly cookies automatically
      cache: "no-store",
    });

  let response = await makeRequest();

  // 401 — try to refresh the session via /api/auth/refresh, then retry once
  if (response.status === 401) {
    if (isRefreshing) {
      // Another request is already refreshing — queue up and retry after
      await new Promise<void>((resolve) => pendingQueue.push(resolve));
      response = await makeRequest();
    } else {
      isRefreshing = true;
      try {
        const refreshRes = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        });

        isRefreshing = false;
        processQueue();

        if (!refreshRes.ok) {
          onUnauthenticated?.();
          throw new ApiError("Session expired", 401);
        }

        response = await makeRequest();
      } catch (err) {
        isRefreshing = false;
        processQueue();
        if (err instanceof ApiError) throw err;
        onUnauthenticated?.();
        throw new ApiError("Session expired", 401);
      }
    }
  }

  if (!response.ok) {
    let message = "An error occurred";
    let code: string | undefined;
    try {
      const err = await response.json();
      message = err.message ?? err.error ?? message;
      code = err.code;
    } catch {
      // ignore JSON parse failures
    }
    throw new ApiError(message, response.status, code);
  }

  if (response.status === 204) return undefined as T;

  const json = await response.json();
  return (json.data ?? json) as T;
}

// ─── Convenience methods ──────────────────────────────────────────────────────

export const apiGet = <T>(path: string, opts?: FetchOptions) =>
  apiFetch<T>(path, { method: "GET", ...opts });

export const apiPost = <T>(path: string, body?: unknown, opts?: FetchOptions) =>
  apiFetch<T>(path, {
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...opts,
  });

export const apiPut = <T>(path: string, body?: unknown, opts?: FetchOptions) =>
  apiFetch<T>(path, {
    method: "PUT",
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...opts,
  });

export const apiPatch = <T>(path: string, body?: unknown, opts?: FetchOptions) =>
  apiFetch<T>(path, {
    method: "PATCH",
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...opts,
  });

export const apiDelete = <T>(path: string, opts?: FetchOptions) =>
  apiFetch<T>(path, { method: "DELETE", ...opts });
