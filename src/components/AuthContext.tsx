"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { UserRole } from "@/lib/auth";

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole | null;
  emailVerified: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isLoggedIn: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const broadcastedUserIdRef = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        setUser(null);
        return;
      }
      const data = (await response.json().catch(() => null)) as { user?: AuthUser | null } | null;
      const nextUser = data && typeof data === "object" ? (data.user ?? null) : null;
      setUser(nextUser);
      if (
        nextUser?.emailVerified &&
        nextUser.id &&
        broadcastedUserIdRef.current !== nextUser.id &&
        typeof BroadcastChannel !== "undefined"
      ) {
        broadcastedUserIdRef.current = nextUser.id;
        const channel = new BroadcastChannel("wellcraft-auth");
        channel.postMessage({ type: "verified", userId: nextUser.id });
        channel.close();
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("wellcraft-auth");
      channel.onmessage = (event) => {
        const incomingId = (event.data as { userId?: string } | null)?.userId;
        if (!incomingId || incomingId !== broadcastedUserIdRef.current) {
          void refresh();
        }
      };
      return () => channel.close();
    }
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await fetch("/auth/sign-out", { method: "POST" });
    } catch {
      // Clear local session state and redirect even if the network request fails.
    }
    setUser(null);
    window.location.assign("/");
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isLoggedIn: Boolean(user),
      refresh,
      logout,
    }),
    [user, loading, refresh, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
