import { apiPost } from "./client";

// ── Public endpoints (no auth needed) — routed through proxy ──────────────────

export const signupUser = (email: string, password: string) =>
  apiPost<{ message: string }>("/auth/signup", { email, password });

export const verifyEmail = (email: string, code: string) =>
  apiPost<{ message: string }>("/auth/verify", { email, code });

export const resendOtp = (email: string) =>
  apiPost<{ message: string }>("/auth/request-otp", { email });

export const forgotPassword = (email: string) =>
  apiPost<{ message: string }>("/auth/forgot-password", { email });

export const resetPassword = (email: string, code: string, new_password: string) =>
  apiPost<{ message: string }>("/auth/reset-password", { email, code, new_password });

// ── Auth endpoints — go through dedicated Next.js routes that manage cookies ───

export class LoginError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
    this.name = "LoginError";
  }
}

/** Sign in. The Next.js route sets HttpOnly access + refresh token cookies. */
export async function loginUser(email: string, password: string): Promise<void> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as Record<string, string>;
    throw new LoginError(err.message || "Login failed", err.code);
  }
}

/** Sign out. The Next.js route clears both auth cookies. */
export async function logoutUser(): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
    cache: "no-store",
  });
}
