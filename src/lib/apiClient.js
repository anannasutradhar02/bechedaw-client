// src/lib/apiClient.js
"use client";

import { authClient } from "@/lib/auth-client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function authFetch(path, options = {}) {
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error("Please sign in first to access this resource.");
  }

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${data.token}`);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }

  return res.json();
}