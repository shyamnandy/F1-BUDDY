/**
 * The admin sign-in (spec §14): the bearer token lives in memory only, never in storage, a log or a URL, so every visit
 * to the Admin page (and every reload) asks for the password again; the page signs out when it is left. The token
 * also signs itself out when it expires, and a 401 on any admin call signs out too.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { ApiError, apiPost } from "../api/client";
import type { AccessToken } from "../api/types";

export const EXPIRED_NOTICE = "Your sign-in expired. Sign in again.";

export interface Admin {
  token: string | null;
  expiresAt: number | null;
  notice: string | null;
  signIn(password: string): Promise<void>;
  signOut(notice?: string): void;
  /** Runs `fn` with the token; a 401 signs out (with the expiry notice) and rethrows. */
  call<T>(fn: (token: string) => Promise<T>): Promise<T>;
}

interface SignedIn {
  token: string;
  expiresAt: number;
}

const AdminContext = createContext<Admin | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SignedIn | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const signOut = useCallback((message?: string) => {
    setSession(null);
    setNotice(message ?? null);
  }, []);

  const signIn = useCallback(async (password: string) => {
    const { access_token, expires_in } = await apiPost<AccessToken>("/api/auth/login", { password });
    const next = { token: access_token, expiresAt: Date.now() + expires_in * 1000 };
    setSession(next);
    setNotice(null);
  }, []);

  const token = session?.token ?? null;
  const call = useCallback(async <T,>(fn: (token: string) => Promise<T>): Promise<T> => {
    if (!token) throw new ApiError(401, "unauthorized", "Sign in first.");
    try {
      return await fn(token);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) signOut(EXPIRED_NOTICE);
      throw error;
    }
  }, [token, signOut]);

  const expiresAt = session?.expiresAt ?? null;
  useEffect(() => {
    if (expiresAt === null) return;
    // setTimeout caps at about 24.8 days; a token lives minutes, so the clamp never matters.
    const timer = setTimeout(() => signOut(EXPIRED_NOTICE), Math.max(0, Math.min(expiresAt - Date.now(), 2 ** 31 - 1)));
    return () => clearTimeout(timer);
  }, [expiresAt, signOut]);

  const value = useMemo<Admin>(
    () => ({ token, expiresAt, notice, signIn, signOut, call }), [token, expiresAt, notice, signIn, signOut, call]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): Admin {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error("useAdmin needs an AdminProvider.");
  return admin;
}
