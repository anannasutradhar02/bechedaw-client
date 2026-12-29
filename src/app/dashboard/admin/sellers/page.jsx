"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const FILTERS = ["all", "pending", "approved", "rejected"];

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token = localStorage.getItem("bechedaw_token") || "";
    return token ? { Authorization: `Bearer ${token}` } : {};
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

function normalizeSellers(payload, statusFilter) {
    const rawList = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.sellers)
            ? payload.sellers
            : Array.isArray(payload?.applications)
                ? payload.applications
                : Array.isArray(payload?.users)
                    ? payload.users
                    : [];

    const sellerCandidates = rawList.filter((item) => {
        const role = String(item?.role || "").toLowerCase();
        if (role === "admin") return false;
        const sellerStatus = String(
            item?.sellerStatus || item?.status || ""
        ).toLowerCase();
        return (
            role === "seller" ||
            ["pending", "approved", "rejected"].includes(sellerStatus)
        );
    });

    if (statusFilter === "all") return sellerCandidates;

    return sellerCandidates.filter((item) => {
        const status = String(
            item?.sellerStatus || item?.status || "pending"
        ).toLowerCase();
        return status === statusFilter;
    });
}

export default function AdminSellersPage() {
    const [currentUser, setCurrentUser] = useState(() => readCachedUser());
    const [sellers, setSellers] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");

    const loadCurrentUser = useCallback(async () => {
        const cached = readCachedUser();
        if (cached) {
            setCurrentUser(cached);
        }

        try {
            const headers = getAuthHeaders();
            const res = await fetch(`${API_URL}/api/auth/me`, {
                credentials: "include",
                headers,
            });
            if (!res.ok) return;
            const data = await res.json();
            const freshUser = data?.user || (data?.email ? data : null);
            if (freshUser) {
                setCurrentUser(freshUser);
                if (typeof window !== "undefined") {
                    localStorage.setItem("bechedaw_user", JSON.stringify(freshUser));
                }
            }
        } catch {
            // Keep cached user on transient network error
        }
    }, []);

    const loadSellers = useCallback(async () => {
        try {
            setLoading(true);
            const headers = getAuthHeaders();
            const query = filter === "all" ? "" : `?status=${filter}`;

            let res = await fetch(`${API_URL}/api/admin/sellers${query}`, {
                credentials: "include",
                headers,
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/users`, {
                    credentials: "include",
                    headers,
                });
            }

            if (!res.ok) {
                setSellers([]);
                return;
            }

            const data = await res.json();
            setSellers(normalizeSellers(data, filter));
        } finally {
            setLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        loadCurrentUser();
    }, [loadCurrentUser]);

    useEffect(() => {
        loadSellers();
    }, [loadSellers]);

    const reviewSeller = async (id, action) => {
        try {
            setBusyId(id);
            setNotice("");
            const headers = {
                "Content-Type": "application/json",
                ...getAuthHeaders(),
            };

            let res = await fetch(`${API_URL}/api/admin/sellers/${id}/${action}`, {
                method: "PATCH",
                credentials: "include",
                headers,
            });

            if (res.status === 404) {
                if (action === "suspend" || action === "unsuspend") {
                    res = await fetch(`${API_URL}/api/users/${id}/ban`, {
                        method: "PATCH",
                        credentials: "include",
                        headers,
                        body: JSON.stringify({ isBanned: action === "suspend" }),
                    });
                } else {
                    const sellerStatus = action === "approve" ? "approved" : "rejected";
                    res = await fetch(`${API_URL}/api/users/${id}/seller-status`, {
                        method: "PATCH",
                        credentials: "include",
                        headers,
                        body: JSON.stringify({ sellerStatus }),
                    });
                }
            }

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Action failed.");

            const messageMap = {
                approve: "Seller approve completed.",
                reject: "Seller reject completed.",
                suspend: "Seller suspended.",
                unsuspend: "Seller unsuspended.",
            };
            setNotice(messageMap[action] || `Seller ${action} completed.`);
            await loadSellers();
        } catch (err) {
            setNotice(err instanceof Error ? err.message : "Action failed.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <DashboardShell
            role="admin"
            title="Manage Sellers"
            subtitle="Approve or reject pending applications, inspect sales, and suspend accounts."
            user={currentUser}
        >
            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    {notice}
                </div>
            )}

            <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                    <button
                        key={f}
                        type="button"
                        onClick={() => setFilter(f)}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${filter === f
                                ? "bg-slate-900 text-white"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                    >
                        {f}
                    </button>
                ))}
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Seller / Business</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5">Listings / Sales</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-5 py-8 text-center text-slate-400"
                                    >
                                        Loading sellers...
                                    </td>
                                </tr>
                            ) : sellers.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-5 py-8 text-center text-slate-500"
                                    >
                                        No seller accounts found.
                                    </td>
                                </tr>
                            ) : (
                                sellers.map((s) => {
                                    const id = s._id || s.id;
                                    const status = String(
                                        s.sellerStatus || s.status || "pending"
                                    ).toLowerCase();
                                    const isBanned = Boolean(s.isBanned);

                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">
                                                    {s.businessName || s.name || "Seller"}
                                                </p>
                                                <p className="text-xs text-slate-500">{s.email}</p>
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                {isBanned ? "suspended" : status}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600 tabular-nums">
                                                {s.listingsCount || 0} listings • ৳
                                                {Number(s.totalSales || 0).toLocaleString()}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                {isBanned ? (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => reviewSeller(id, "unsuspend")}
                                                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                                    >
                                                        Unsuspend
                                                    </button>
                                                ) : status === "approved" ? (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => reviewSeller(id, "suspend")}
                                                        className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                                    >
                                                        Suspend
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button
                                                            type="button"
                                                            disabled={busyId === id}
                                                            onClick={() => reviewSeller(id, "approve")}
                                                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                        >
                                                            Approve
                                                        </button>
                                                        {status !== "rejected" && (
                                                            <button
                                                                type="button"
                                                                disabled={busyId === id}
                                                                onClick={() => reviewSeller(id, "reject")}
                                                                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                                            >
                                                                Reject
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            disabled={busyId === id}
                                                            onClick={() => reviewSeller(id, "suspend")}
                                                            className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                                        >
                                                            Suspend
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </DashboardShell>
    );
}