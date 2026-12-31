"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { saveAuthSession } from "@/lib/auth-client";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
  ? String(RAW_API_URL).replace(/\/+$/, "")
  : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;

const AUTH_IMAGE =
  "https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1200&q=85";
const OAUTH_CALLBACK_STORAGE_KEY = "bechedaw_oauth_callback_url";

function decodeBase64Url(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "="
  );
  return atob(padded);
}

function getDashboardRoute(role) {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

function getSafeCallbackUrl(raw) {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "";
  if (trimmed.startsWith("/login") || trimmed.startsWith("/register")) return "";
  return trimmed;
}

function LoginContent() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [callbackUrl, setCallbackUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error");
    const oauthPayload = params.get("oauth");
    const sellerPending = params.get("seller") === "pending";
    const queryCallback = getSafeCallbackUrl(
      params.get("callbackUrl") || params.get("redirect") || ""
    );

    if (queryCallback) {
      setCallbackUrl(queryCallback);
      try {
        sessionStorage.setItem(OAUTH_CALLBACK_STORAGE_KEY, queryCallback);
      } catch {
        // Ignore storage errors
      }
    }

    if (sellerPending) {
      setNotice(
        "Your seller account is pending admin approval. You can sign in to view your status."
      );
    }

    if (oauthError) {
      setError(oauthError);
      return;
    }

    if (oauthPayload) {
      try {
        const parsed = JSON.parse(decodeBase64Url(oauthPayload));
        saveAuthSession(parsed?.token || null, parsed?.user || null);
        window.dispatchEvent(new Event("bechedaw-auth-change"));

        let savedCallback = queryCallback;
        if (!savedCallback) {
          try {
            savedCallback = getSafeCallbackUrl(
              sessionStorage.getItem(OAUTH_CALLBACK_STORAGE_KEY) || ""
            );
            sessionStorage.removeItem(OAUTH_CALLBACK_STORAGE_KEY);
          } catch {
            savedCallback = "";
          }
        }

        window.history.replaceState({}, "", "/login");

        router.replace(savedCallback || getDashboardRoute(parsed?.user?.role));
        router.refresh();
      } catch {
        setError("Google login session could not be processed.");
      }
    }
  }, [router]);

  const handleGoogleLogin = () => {
    const redirectOrigin =
      typeof window !== "undefined"
        ? window.location.origin
        : (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

    if (typeof window !== "undefined" && callbackUrl) {
      try {
        sessionStorage.setItem(OAUTH_CALLBACK_STORAGE_KEY, callbackUrl);
      } catch {
        // Ignore storage errors
      }
    }

    const googleAuthUrl = new URL(`${API_BASE}/auth/google`);
    googleAuthUrl.searchParams.set("redirect_to", `${redirectOrigin}/login`);
    window.location.href = googleAuthUrl.toString();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Invalid credentials");

      saveAuthSession(data.token || null, data.user || null);
      window.dispatchEvent(new Event("bechedaw-auth-change"));

      let targetRoute = callbackUrl;
      if (!targetRoute && typeof window !== "undefined") {
        try {
          targetRoute = getSafeCallbackUrl(
            sessionStorage.getItem(OAUTH_CALLBACK_STORAGE_KEY) || ""
          );
          sessionStorage.removeItem(OAUTH_CALLBACK_STORAGE_KEY);
        } catch {
          targetRoute = "";
        }
      }

      router.push(targetRoute || getDashboardRoute(data.user?.role));
      router.refresh();
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-2xl lg:grid-cols-12">
        <div className="relative hidden flex-col justify-between bg-slate-950 p-10 text-white lg:col-span-6 lg:flex">
          <img
            src={AUTH_IMAGE}
            alt="Bechedaw shopping experience"
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-emerald-950/60" />

          <div className="relative flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-sm font-extrabold text-slate-950">
              B
            </span>
            <span className="text-lg font-bold">Bechedaw.com</span>
          </div>

          <div className="relative space-y-3">
            <span className="inline-flex rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              Welcome Back
            </span>
            <h2 className="text-3xl font-extrabold leading-tight">
              Manage orders, listings &amp; verified payouts.
            </h2>
            <p className="text-sm text-slate-300">
              Sign in to access your personalized marketplace dashboard.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Sign in
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            New to Bechedaw?{" "}
            <Link href="/register" className="font-semibold text-emerald-600 hover:underline">
              Create an account
            </Link>
          </p>

          {notice && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
              {notice}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.26v3.1C3.23 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.62H1.26A11.97 11.97 0 0 0 0 12c0 1.93.46 3.75 1.26 5.38l4.02-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.7 1.26 6.62l4.02 3.1c.95-2.85 3.6-4.97 6.72-4.97z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="mx-3 text-xs font-medium text-slate-400">or</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-slate-900 to-emerald-700 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/20 transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}