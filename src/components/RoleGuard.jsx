"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function normalizeRole(role) {
    const r = String(role || "").toLowerCase();
    if (r === "buyer") return "user";
    return r;
}

function readCachedUser() {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem("bechedaw_user");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed?.user || parsed || null;
    } catch {
        return null;
    }
}

function clearStoredAuth() {
    if (typeof window === "undefined") return;
    localStorage.removeItem("bechedaw_token");
    localStorage.removeItem("bechedaw_user");
}

export default function RoleGuard({
    allowedRoles = [],
    requireApprovedSeller = false,
    children,
}) {
    const [status, setStatus] = useState("loading"); // loading | ok | unauth | forbidden | pending
    const [user, setUser] = useState(() => readCachedUser());

    const rolesKey = JSON.stringify((allowedRoles || []).map(normalizeRole));
    const normalizedAllowed = useMemo(() => JSON.parse(rolesKey), [rolesKey]);

    useEffect(() => {
        let active = true;

        const evaluateUser = (currentUser) => {
            if (currentUser?.isBanned) {
                return "forbidden";
            }
            const currentRole = normalizeRole(currentUser?.role);
            if (
                normalizedAllowed.length > 0 &&
                !normalizedAllowed.includes(currentRole)
            ) {
                return "forbidden";
            }
            if (
                requireApprovedSeller &&
                currentRole === "seller" &&
                currentUser?.sellerStatus !== "approved"
            ) {
                return "pending";
            }
            return "ok";
        };

        (async () => {
            try {
                const token =
                    typeof window !== "undefined"
                        ? localStorage.getItem("bechedaw_token") || ""
                        : "";

                const headers = token ? { Authorization: `Bearer ${token}` } : {};

                const res = await fetch(`${API_URL}/api/auth/me`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                });

                if (res.status === 401) {
                    clearStoredAuth();
                    if (active) {
                        setUser(null);
                        setStatus("unauth");
                    }
                    return;
                }

                if (!res.ok) {
                    const cached = readCachedUser();
                    if (cached && active) {
                        setUser(cached);
                        setStatus(evaluateUser(cached));
                        return;
                    }
                    if (active) setStatus("unauth");
                    return;
                }

                const data = await res.json();
                const currentUser = data.user || data;
                if (!active) return;

                setUser(currentUser);
                if (typeof window !== "undefined" && currentUser) {
                    localStorage.setItem("bechedaw_user", JSON.stringify(currentUser));
                }

                setStatus(evaluateUser(currentUser));
            } catch {
                const cached = readCachedUser();
                if (cached && active) {
                    setUser(cached);
                    setStatus(evaluateUser(cached));
                } else if (active) {
                    setStatus("unauth");
                }
            }
        })();

        return () => {
            active = false;
        };
    }, [normalizedAllowed, requireApprovedSeller]);

    if (status === "loading") {
        return (
            <div className="mx-auto max-w-5xl px-4 py-12">
                <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
            </div>
        );
    }

    if (status === "unauth") {
        return (
            <div className="mx-auto max-w-lg px-4 py-16 text-center">
                <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                    <h1 className="text-2xl font-bold text-slate-900">Sign in required</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Please log in with an authorized account to access this page.
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <Link
                            href="/login"
                            className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Login
                        </Link>
                        <Link
                            href="/"
                            className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    if (status === "pending") {
        const isRejected = user?.sellerStatus === "rejected";
        return (
            <div className="mx-auto max-w-xl px-4 py-16 text-center">
                <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-sm">
                    <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                        Seller Status: {user?.sellerStatus || "pending"}
                    </span>
                    <h1 className="mt-3 text-2xl font-bold text-slate-900">
                        {isRejected ? "Seller application rejected" : "Seller approval pending"}
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        {isRejected
                            ? "Your seller application was not approved. You can update and resubmit from your dashboard."
                            : "Your seller account is currently under admin review. You cannot access seller tools or create listings until approved."}
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <Link
                            href="/dashboard/user/become-seller"
                            className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Check Application
                        </Link>
                        <Link
                            href="/dashboard/user"
                            className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Buyer Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    if (status === "forbidden") {
        return (
            <div className="mx-auto max-w-lg px-4 py-16 text-center">
                <div className="rounded-3xl border border-rose-200 bg-white p-8 shadow-sm">
                    <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                        403 Unauthorized
                    </span>
                    <h1 className="mt-3 text-2xl font-bold text-slate-900">Access denied</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Your account role does not have permission to view this resource.
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <Link
                            href="/"
                            className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return children;
}