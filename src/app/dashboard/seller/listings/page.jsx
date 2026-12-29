"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const FILTERS = ["all", "pending", "approved", "active", "rejected", "sold"];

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

function toArray(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === "object") {
        if (Array.isArray(payload.listings)) return payload.listings;
        if (Array.isArray(payload.items)) return payload.items;
        if (Array.isArray(payload.data)) return payload.data;
    }
    return [];
}

export default function SellerListingsPage() {
    const [currentUser, setCurrentUser] = useState(() => readCachedUser());
    const [listings, setListings] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");

    const loadUser = useCallback(async () => {
        const cached = readCachedUser();
        if (cached) setCurrentUser(cached);

        try {
            const res = await fetch(`${API_URL}/api/auth/me`, {
                credentials: "include",
                headers: getAuthHeaders(),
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
            // Keep cached user on network error
        }
    }, []);

    const loadListings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const headers = getAuthHeaders();

            let res = await fetch(`${API_URL}/api/seller/listings`, {
                credentials: "include",
                headers,
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/listings?mine=true`, {
                    credentials: "include",
                    headers,
                });
            }

            const rawText = await res.text();
            let data = {};
            try {
                data = rawText ? JSON.parse(rawText) : {};
            } catch {
                throw new Error(`Server returned ${res.status} instead of JSON.`);
            }

            if (!res.ok) {
                throw new Error(
                    data?.message || `Failed to load your listings (${res.status}).`
                );
            }

            let items = toArray(data);

            const activeUser = readCachedUser() || currentUser;
            if (
                items.length > 0 &&
                activeUser &&
                !Array.isArray(data) &&
                !data?.listings &&
                !data?.items
            ) {
                const uid = String(activeUser._id || activeUser.id || "");
                const email = String(activeUser.email || "").toLowerCase();
                items = items.filter((item) => {
                    const itemSellerId = String(
                        item?.sellerId || item?.userId || item?.ownerId || ""
                    );
                    const itemSellerEmail = String(
                        item?.sellerEmail || item?.email || ""
                    ).toLowerCase();
                    return (uid && itemSellerId === uid) || (email && itemSellerEmail === email);
                });
            }

            setListings(items);
        } catch (err) {
            setListings([]);
            setError(
                err instanceof Error ? err.message : "Failed to load your listings."
            );
        } finally {
            setLoading(false);
        }
    }, [currentUser]);

    useEffect(() => {
        loadUser();
    }, [loadUser]);

    useEffect(() => {
        loadListings();
    }, [loadListings]);

    const handleDelete = async (id) => {
        try {
            setBusyId(id);
            setNotice("");
            const res = await fetch(`${API_URL}/api/seller/listings/${id}`, {
                method: "DELETE",
                credentials: "include",
                headers: getAuthHeaders(),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to delete listing.");
            }
            setNotice("Listing deleted.");
            await loadListings();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete listing.");
        } finally {
            setBusyId(null);
        }
    };

    const filteredListings =
        filter === "all"
            ? listings
            : listings.filter(
                (item) =>
                    String(item?.status || "pending").toLowerCase() === filter
            );

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="My Listings"
            subtitle="Manage your published, pending, and sold items."
            user={currentUser}
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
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

                <Link
                    href="/dashboard/seller/listings/create"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                    Create Listing
                </Link>
            </div>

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

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Listing</th>
                                <th className="px-5 py-3.5">Category</th>
                                <th className="px-5 py-3.5">Price</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-8 text-center text-slate-400"
                                    >
                                        Loading your listings...
                                    </td>
                                </tr>
                            ) : filteredListings.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-8 text-center text-slate-500"
                                    >
                                        No listings found in this tab.
                                    </td>
                                </tr>
                            ) : (
                                filteredListings.map((item) => {
                                    const id = item._id || item.id;
                                    const status = String(item?.status || "pending").toLowerCase();
                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">
                                                    {item.title || "Untitled Listing"}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {item.location || "Bangladesh"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                {item.category || "General"}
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
                                                <button
                                                    type="button"
                                                    disabled={busyId === id}
                                                    onClick={() => handleDelete(id)}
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