"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STATUS_FILTERS = ["all", "pending", "approved", "active", "rejected", "sold"];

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

function extractListings(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === "object") {
        if (Array.isArray(payload.listings)) return payload.listings;
        if (Array.isArray(payload.items)) return payload.items;
        if (Array.isArray(payload.data)) return payload.data;
    }
    return [];
}

export default function AdminListingsPage() {
    const [currentUser, setCurrentUser] = useState(() => readCachedUser());
    const [listings, setListings] = useState([]);
    const [statusFilter, setStatusFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const loadCurrentUser = useCallback(async () => {
        const cached = readCachedUser();
        if (cached) setCurrentUser(cached);

        try {
            const res = await fetch(`${API_URL}/api/auth/me`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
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

    const loadListings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const fetchOpts = {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            };

            let res = await fetch(`${API_URL}/api/admin/listings?status=all`, fetchOpts);

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/listings?status=all&includeAll=true`, fetchOpts);
            }

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/listings`, fetchOpts);
            }

            const rawText = await res.text();
            let data = {};
            try {
                data = rawText ? JSON.parse(rawText) : {};
            } catch {
                throw new Error(`Server returned ${res.status} instead of JSON.`);
            }

            if (!res.ok) {
                throw new Error(data?.message || `Failed to load listings (${res.status}).`);
            }

            setListings(extractListings(data));
        } catch (err) {
            setListings([]);
            setError(err instanceof Error ? err.message : "Failed to load listings.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCurrentUser();
    }, [loadCurrentUser]);

    useEffect(() => {
        loadListings();
    }, [loadListings]);

    const updateStatus = async (id, nextStatus) => {
        try {
            setBusyId(id);
            setNotice("");
            setError("");
            const headers = {
                "Content-Type": "application/json",
                ...getAuthHeaders(),
            };

            let res = await fetch(`${API_URL}/api/admin/listings/${id}/status`, {
                method: "PATCH",
                credentials: "include",
                cache: "no-store",
                headers,
                body: JSON.stringify({ status: nextStatus }),
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/listings/${id}`, {
                    method: "PATCH",
                    credentials: "include",
                    cache: "no-store",
                    headers,
                    body: JSON.stringify({ status: nextStatus }),
                });
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to update listing status.");
            }

            setNotice(`Listing marked as ${nextStatus}.`);
            await loadListings();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update status.");
        } finally {
            setBusyId(null);
        }
    };

    const deleteListing = async (id) => {
        try {
            setBusyId(id);
            setNotice("");
            setError("");

            let res = await fetch(`${API_URL}/api/admin/listings/${id}`, {
                method: "DELETE",
                credentials: "include",
                cache: "no-store",
                headers: getAuthHeaders(),
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/listings/${id}`, {
                    method: "DELETE",
                    credentials: "include",
                    cache: "no-store",
                    headers: getAuthHeaders(),
                });
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to delete listing.");
            }

            setNotice("Listing removed.");
            await loadListings();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete listing.");
        } finally {
            setBusyId(null);
        }
    };

    const visibleListings = useMemo(() => {
        const q = search.trim().toLowerCase();
        return listings.filter((item) => {
            const st = String(item?.status || "pending").toLowerCase();
            if (statusFilter !== "all" && st !== statusFilter) return false;
            if (!q) return true;
            const title = String(item?.title || "").toLowerCase();
            const category = String(item?.category || "").toLowerCase();
            const seller = String(item?.sellerEmail || "").toLowerCase();
            return title.includes(q) || category.includes(q) || seller.includes(q);
        });
    }, [listings, statusFilter, search]);

    return (
        <DashboardShell
            role="admin"
            title="Manage Listings"
            subtitle="Approve pending submissions, toggle featured status, or remove policy violations."
            user={currentUser}
        >
            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    {notice}
                </div>
            )}

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadListings}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search listings by title or category..."
                    className="w-full max-w-md rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />

                <div className="flex flex-wrap gap-2">
                    {STATUS_FILTERS.map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${statusFilter === st
                                    ? "bg-slate-900 text-white"
                                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            {st}
                        </button>
                    ))}
                </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Listing</th>
                                <th className="px-5 py-3.5">Price</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                                        Loading listings...
                                    </td>
                                </tr>
                            ) : visibleListings.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                                        No matching listings.
                                    </td>
                                </tr>
                            ) : (
                                visibleListings.map((item) => {
                                    const id = item._id || item.id;
                                    const status = String(item?.status || "pending").toLowerCase();

                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">
                                                    {item.title || "Untitled Listing"}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {item.category || "General"}
                                                    {item.sellerEmail ? ` • ${item.sellerEmail}` : ""}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                                                ৳{Number(item.price || 0).toLocaleString()}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                {status}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                <Link
                                                    href={`/listings/${id}`}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    View
                                                </Link>
                                                {status !== "approved" && status !== "active" && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => updateStatus(id, "approved")}
                                                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                    >
                                                        Approve
                                                    </button>
                                                )}
                                                {status !== "rejected" && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => updateStatus(id, "rejected")}
                                                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                                    >
                                                        Reject
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={busyId === id}
                                                    onClick={() => deleteListing(id)}
                                                    className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                                >
                                                    Delete
                                                </button>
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