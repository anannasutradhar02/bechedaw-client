"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
    ? String(RAW_API_URL).replace(/\/+$/, "")
    : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;
const FILTERS = ["all", "pending", "approved", "rejected"];

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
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
    const [error, setError] = useState("");
    const [selectedSeller, setSelectedSeller] = useState(null);
    const [sellerListings, setSellerListings] = useState([]);
    const [sellerSales, setSellerSales] = useState([]);
    const [loadingDetails, setLoadingDetails] = useState(false);

    const loadCurrentUser = useCallback(async () => {
        const cached = readCachedUser();
        if (cached) {
            setCurrentUser(cached);
        }

        try {
            const headers = getAuthHeaders();
            const res = await fetch(`${API_BASE}/auth/me`, {
                credentials: "include",
                cache: "no-store",
                headers,
            });
            if (!res.ok) return;
            const data = await res.json().catch(() => ({}));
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
            setError("");
            const headers = getAuthHeaders();
            const query = filter === "all" ? "" : `?status=${filter}`;

            let res = await fetch(`${API_BASE}/admin/sellers${query}`, {
                credentials: "include",
                cache: "no-store",
                headers,
            });

            if (res.status === 404) {
                res = await fetch(`${API_BASE}/users`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                });
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load sellers (${res.status}).`);
            }

            setSellers(normalizeSellers(data, filter));
        } catch (err) {
            setSellers([]);
            setError(err instanceof Error ? err.message : "Failed to load sellers.");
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

    const openSellerDetails = async (seller) => {
        setSelectedSeller(seller);
        setSellerListings([]);
        setSellerSales([]);
        setLoadingDetails(true);
        try {
            const headers = getAuthHeaders();
            const email = String(seller?.email || "").toLowerCase();
            const sellerId = String(seller?._id || seller?.id || "");

            const [listingsRes, ordersRes] = await Promise.all([
                fetch(`${API_BASE}/listings?status=all&includeAll=true`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                }),
                fetch(`${API_BASE}/admin/orders`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                }),
            ]);

            if (listingsRes.ok) {
                const lData = await listingsRes.json().catch(() => ({}));
                const allListings = Array.isArray(lData?.listings)
                    ? lData.listings
                    : Array.isArray(lData)
                        ? lData
                        : [];
                setSellerListings(
                    allListings.filter((item) => {
                        const itemEmail = String(item?.sellerEmail || "").toLowerCase();
                        const itemSellerId = String(item?.sellerId || "");
                        return (email && itemEmail === email) || (sellerId && itemSellerId === sellerId);
                    })
                );
            }

            if (ordersRes.ok) {
                const oData = await ordersRes.json().catch(() => ({}));
                const allOrders = Array.isArray(oData?.orders)
                    ? oData.orders
                    : Array.isArray(oData)
                        ? oData
                        : [];
                setSellerSales(
                    allOrders.filter((ord) => {
                        const ordEmail = String(ord?.sellerEmail || "").toLowerCase();
                        const ordSellerId = String(ord?.sellerId || "");
                        return (email && ordEmail === email) || (sellerId && ordSellerId === sellerId);
                    })
                );
            }
        } finally {
            setLoadingDetails(false);
        }
    };

    const reviewSeller = async (id, action) => {
        let rejectionReason = "";
        if (action === "reject") {
            const input = window.prompt(
                "Optional rejection reason (shown to the applicant):",
                ""
            );
            if (input === null) return;
            rejectionReason = input.trim();
        }

        try {
            setBusyId(id);
            setNotice("");
            setError("");
            const headers = {
                "Content-Type": "application/json",
                ...getAuthHeaders(),
            };

            let res = await fetch(`${API_BASE}/admin/sellers/${id}/${action}`, {
                method: "PATCH",
                credentials: "include",
                headers,
                ...(action === "reject"
                    ? { body: JSON.stringify({ rejectionReason }) }
                    : {}),
            });

            if (res.status === 404) {
                if (action === "suspend" || action === "unsuspend") {
                    res = await fetch(`${API_BASE}/users/${id}/ban`, {
                        method: "PATCH",
                        credentials: "include",
                        headers,
                        body: JSON.stringify({ isBanned: action === "suspend" }),
                    });
                } else {
                    const sellerStatus = action === "approve" ? "approved" : "rejected";
                    res = await fetch(`${API_BASE}/users/${id}/seller-status`, {
                        method: "PATCH",
                        credentials: "include",
                        headers,
                        body: JSON.stringify({
                            sellerStatus,
                            ...(sellerStatus === "rejected" ? { rejectionReason } : {}),
                        }),
                    });
                }
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Action failed.");

            const messageMap = {
                approve: "Seller approved successfully.",
                reject: "Seller application rejected.",
                suspend: "Seller suspended.",
                unsuspend: "Seller unsuspended.",
            };
            setNotice(messageMap[action] || `Seller ${action} completed.`);
            await loadSellers();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Action failed.");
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
            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    {error}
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
                                                    {s.businessName || s.shopName || s.name || "Seller"}
                                                </p>
                                                <p className="text-xs text-slate-500">{s.email}</p>
                                                {status === "rejected" && s.rejectionReason && (
                                                    <p className="mt-1 text-[11px] text-rose-600">
                                                        Reason: {s.rejectionReason}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                {isBanned ? "suspended" : status}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600 tabular-nums">
                                                {s.listingsCount || 0} listings • ৳
                                                {Number(s.totalSales || 0).toLocaleString()}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => openSellerDetails(s)}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Listings &amp; Sales
                                                </button>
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

            {selectedSeller && (
                <div className="grid grid-cols-1 gap-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:grid-cols-2">
                    <div className="lg:col-span-2 flex items-center justify-between border-b border-slate-100 pb-4">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                {selectedSeller.businessName || selectedSeller.shopName || selectedSeller.name}
                            </h2>
                            <p className="text-xs text-slate-500">
                                {selectedSeller.email} • {selectedSeller.phone || "No phone"} •{" "}
                                {selectedSeller.address || "No address"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedSeller(null)}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Close
                        </button>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                            Listings ({sellerListings.length})
                        </h3>
                        <div className="mt-3 space-y-2">
                            {loadingDetails ? (
                                <p className="text-xs text-slate-400">Loading...</p>
                            ) : sellerListings.length === 0 ? (
                                <p className="text-xs text-slate-500">No listings found.</p>
                            ) : (
                                sellerListings.map((l) => (
                                    <div
                                        key={l._id || l.id}
                                        className="flex items-center justify-between rounded-2xl border border-slate-100 px-3.5 py-2.5 text-xs"
                                    >
                                        <span className="font-medium text-slate-900">{l.title}</span>
                                        <span className="capitalize text-slate-500">
                                            {l.status || "pending"} • ৳{Number(l.price || 0).toLocaleString()}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                            Sales ({sellerSales.length})
                        </h3>
                        <div className="mt-3 space-y-2">
                            {loadingDetails ? (
                                <p className="text-xs text-slate-400">Loading...</p>
                            ) : sellerSales.length === 0 ? (
                                <p className="text-xs text-slate-500">No sales found.</p>
                            ) : (
                                sellerSales.map((o) => (
                                    <div
                                        key={o._id || o.id}
                                        className="flex items-center justify-between rounded-2xl border border-slate-100 px-3.5 py-2.5 text-xs"
                                    >
                                        <span className="font-medium text-slate-900">
                                            {o.listingTitle || `Order #${String(o._id || o.id).slice(-6)}`}
                                        </span>
                                        <span className="capitalize text-slate-500">
                                            {o.paymentStatus || "unpaid"} • ৳
                                            {Number(o.amount ?? o.totalPrice ?? o.total ?? 0).toLocaleString()}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </DashboardShell>
    );
}