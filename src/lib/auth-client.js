"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:3000",
});

const USER_STORAGE_KEY = "bechedaw_user";
const TOKEN_STORAGE_KEY = "token";

export function getAuthUser() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthUser(user) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function saveAuthSession(tokenOrSession, user) {
  if (typeof window === "undefined") return;
  try {
    if (tokenOrSession && typeof tokenOrSession === "object") {
      if (tokenOrSession.token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, String(tokenOrSession.token));
      }
      if (tokenOrSession.user) {
        setAuthUser(tokenOrSession.user);
      }
      return;
    }
    if (tokenOrSession) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, String(tokenOrSession));
    }
    if (user) {
      setAuthUser(user);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function getCurrentUser() {
  try {
    const sessionRes = await authClient.getSession();
    const sessionUser = sessionRes?.data?.user || null;

    if (!sessionUser) {
      return getAuthUser();
    }

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const meRes = await fetch(`${apiBase}/api/users/me`, {
        credentials: "include",
      });
      if (meRes.ok) {
        const profile = await meRes.json();
        const merged = { ...sessionUser, ...(profile?.user || profile) };
        setAuthUser(merged);
        return merged;
      }
    } catch {
      // fallback to session user if backend profile route isn't reachable
    }

    setAuthUser(sessionUser);
    return sessionUser;
  } catch {
    return getAuthUser();
  }
}