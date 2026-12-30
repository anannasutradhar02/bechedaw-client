"use client";

import { createAuthClient } from "better-auth/react";

const CLIENT_BASE_URL =
  typeof window !== "undefined"
    ? window.location.origin
    : (
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
        "http://localhost:3000"
      ).replace(/\/+$/, "");

export const authClient = createAuthClient({
  baseURL: CLIENT_BASE_URL,
});

const USER_STORAGE_KEY = "bechedaw_user";
const TOKEN_STORAGE_KEY = "bechedaw_token";

export function getAuthToken() {
  if (typeof window === "undefined") return null;
  try {
    return (
      window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
      window.localStorage.getItem("token") ||
      null
    );
  } catch {
    return null;
  }
}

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
    window.localStorage.removeItem("token");
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function getCurrentUser() {
  try {
    const sessionRes = await authClient.getSession();
    const sessionUser = sessionRes?.data?.user || null;

    const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const apiBase = String(rawApiUrl).replace(/\/+$/, "").endsWith("/api")
      ? String(rawApiUrl).replace(/\/+$/, "")
      : `${String(rawApiUrl).replace(/\/+$/, "")}/api`;

    const token = getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      const meRes = await fetch(`${apiBase}/users/me`, {
        credentials: "include",
        headers,
      });
      if (meRes.ok) {
        const profile = await meRes.json();
        const backendUser = profile?.user || profile || null;
        if (backendUser) {
          const merged = sessionUser ? { ...sessionUser, ...backendUser } : backendUser;
          setAuthUser(merged);
          return merged;
        }
      }
    } catch {
      // fallback to session user or local user
    }

    if (sessionUser) {
      setAuthUser(sessionUser);
      return sessionUser;
    }

    return getAuthUser();
  } catch {
    return getAuthUser();
  }
}