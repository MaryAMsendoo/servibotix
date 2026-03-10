"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { User } from "../lib/types";
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
  registerUnauthenticatedHandler,
} from "../lib/api/client";
import { loginUser, logoutUser } from "../lib/api/auth";
import { getMe } from "../lib/api/users";
import { isTokenExpired } from "../lib/utils";
import { API_BASE_URL } from "../lib/constants";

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
      await logoutUser();
    } catch {
      // ignore errors on logout
    } finally {
      clearTokens();
      setUser(null);
    }
  }, []);

  // Register the unauthenticated handler so the API client can trigger logout
  useEffect(() => {
    registerUnauthenticatedHandler(() => {
      clearTokens();
      setUser(null);
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    });
  }, []);

  // Hydrate auth state on mount
  useEffect(() => {
    async function hydrate() {
      const accessToken = getAccessToken();
      const refreshToken = getRefreshToken();

      if (!accessToken && !refreshToken) {
        setIsLoading(false);
        return;
      }

      // If access token is expired, try to refresh first
      if (accessToken && isTokenExpired(accessToken) && refreshToken) {
        try {
          const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
            cache: "no-store",
          });
          if (res.ok) {
            const json = await res.json();
            const newToken = json.data?.token ?? json.token;
            const newRefresh = json.data?.refresh_token ?? json.refresh_token;
            if (newToken && newRefresh) {
              setTokens(newToken, newRefresh);
            } else {
              clearTokens();
              setIsLoading(false);
              return;
            }
          } else {
            clearTokens();
            setIsLoading(false);
            return;
          }
        } catch {
          clearTokens();
          setIsLoading(false);
          return;
        }
      }

      // Fetch user profile
      try {
        const profile = await getMe();
        setUser(profile);
      } catch {
        clearTokens();
      } finally {
        setIsLoading(false);
      }
    }

    hydrate();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginUser(email, password);
    const token = (res as unknown as Record<string, string>).token ?? res.token;
    const refresh = (res as unknown as Record<string, string>).refresh_token ?? res.refresh_token;
    if (token && refresh) {
      setTokens(token, refresh);
    }
    const profile = await getMe();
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
