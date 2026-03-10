import { API_BASE_URL, TOKEN_KEY, REFRESH_TOKEN_KEY } from "../constants";

// ─── Token helpers ────────────────────────────────────────────────────────────

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

function setTokens(token: string, refreshToken: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

// ─── Refresh queue ────────────────────────────────────────────────────────────

type PendingCallback = (token: string | null) => void;

let isRefreshing = false;
let pendingQueue: PendingCallback[] = [];

function processQueue(token: string | null): void {
  pendingQueue.forEach((cb) => cb(token));
  pendingQueue = [];
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });

    if (!res.ok) {
      clearTokens();
      return null;
    }

    const json = await res.json();
    const newToken = json.data?.token ?? json.token;
    const newRefresh = json.data?.refresh_token ?? json.refresh_token;

    if (newToken && newRefresh) {
      setTokens(newToken, newRefresh);
      return newToken;
    }
    clearTokens();
    return null;
  } catch {
    clearTokens();
    return null;
  }
}

// ─── Logout callback ──────────────────────────────────────────────────────────
// Set by AuthContext so the API client can trigger logout on auth failure

let onUnauthenticated: (() => void) | null = null;

export function registerUnauthenticatedHandler(fn: () => void): void {
  onUnauthenticated = fn;
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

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

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const { skipAuth = false, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;

  const makeRequest = async (authToken?: string): Promise<Response> => {
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return fetch(url, {
      ...fetchOptions,
      headers,
      cache: "no-store",
    });
  };

  let response = await makeRequest();

  // Handle 401 — attempt token refresh once
  if (response.status === 401 && !skipAuth) {
    if (isRefreshing) {
      // Wait for the in-progress refresh
      const newToken = await new Promise<string | null>((resolve) => {
        pendingQueue.push(resolve);
      });

      if (!newToken) {
        onUnauthenticated?.();
        throw new ApiError("Session expired", 401);
      }

      response = await makeRequest(newToken);
    } else {
      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();
        processQueue(newToken);
        isRefreshing = false;

        if (!newToken) {
          onUnauthenticated?.();
          throw new ApiError("Session expired", 401);
        }

        response = await makeRequest(newToken);
      } catch (err) {
        isRefreshing = false;
        processQueue(null);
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

  // Some endpoints return 204 No Content
  if (response.status === 204) return undefined as T;

  const json = await response.json();
  // Many endpoints wrap data in { data: ... } or { message, data } — unwrap if needed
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

// Re-export token helpers for use in AuthContext
export { getAccessToken, getRefreshToken, setTokens, clearTokens };
