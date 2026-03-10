"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { User } from "../lib/types";
import { registerUnauthenticatedHandler } from "../lib/api/client";
import { loginUser, logoutUser } from "../lib/api/auth";
import { getMe } from "../lib/api/users";

const AUTH_PATHS = ["/login", "/signup", "/verify", "/forgot-password", "/reset-password"];

function isOnAuthPage() {
  if (typeof window === "undefined") return false;
  return AUTH_PATHS.some((p) => window.location.pathname === p || window.location.pathname.startsWith(p + "/"));
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await logoutUser(); // clears HttpOnly cookies via /api/auth/logout
    } catch {
      // ignore errors on logout
    } finally {
      setUser(null);
    }
  }, []);

  // Register the unauthenticated handler so the API client can trigger logout.
  // Never redirect if we're already on an auth page — that would cause an
  // infinite loop when the initial hydration finds no valid session.
  useEffect(() => {
    registerUnauthenticatedHandler(() => {
      setUser(null);
      if (!isOnAuthPage()) {
        window.location.href = "/login";
      }
    });
  }, []);

  // Hydrate auth state on mount using a plain fetch so we never trigger the
  // apiFetch 401 → refresh → onUnauthenticated chain during startup.
  // If there's no valid cookie we just stay logged out quietly.
  useEffect(() => {
    async function hydrate() {
      try {
        const res = await fetch("/api/proxy/users/me", {
          credentials: "include",
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          setUser((json.data ?? json) as User);
        }
        // non-2xx → not authenticated, stay logged out, no redirect
      } catch {
        // network error — stay logged out
      } finally {
        setIsLoading(false);
      }
    }

    hydrate();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await loginUser(email, password); // sets HttpOnly cookies via /api/auth/login
    const profile = await getMe();   // fetch user profile through proxy
    setUser(profile);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
