"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
    ? String(RAW_API_URL).replace(/\/+$/, "")
    : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function AdminDashboardPage() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalSellers: 0,
        pendingSellers: 0,
        approvedSellers: 0,
        totalListings: 0,
        activeListings: 0,
        pendingListings: 0,
        soldListings: 0,
        totalOrders: 0,
        completedSales: 0,
        completedRevenue: 0,
        totalRevenue: 0,
        monthlyTrends: [],
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadStats = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await fetch(`${API_BASE}/admin/stats`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load admin stats (${res.status})`);
            }
            const s = data.stats || data;
            setStats({
                totalUsers: Number(s.totalUsers || 0),
                totalSellers: Number(s.totalSellers || 0),
                pendingSellers: Number(s.pendingSellers || 0),
                approvedSellers: Number(s.approvedSellers || 0),
                totalListings: Number(s.totalListings || 0),
                activeListings: Number(s.activeListings || 0),
                pendingListings: Number(s.pendingListings || 0),
                soldListings: Number(s.soldListings || 0),
                totalOrders: Number(s.totalOrders || 0),
                completedSales: Number(s.completedSales || 0),
                completedRevenue: Number(s.completedRevenue || 0),
                totalRevenue: Number(s.totalRevenue || 0),
                monthlyTrends: Array.isArray(s.monthlyTrends) ? s.monthlyTrends : [],
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load admin stats.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    return (
        <DashboardShell
            role="admin"
            title="Admin Overview"
            subtitle="MongoDB aggregation metrics across users, sellers, listings, orders, and revenue."
        >
            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadStats}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            {!loading && stats.pendingListings > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300 bg-amber-50 px-6 py-4 shadow-sm">
                    <div className="flex items-center gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-base font-extrabold text-white tabular-nums">
                            {stats.pendingListings}
                        </span>
                        <div>
                            <p className="text-sm font-bold text-amber-950">
                                {stats.pendingListings} pending{" "}
                                {stats.pendingListings === 1 ? "listing" : "listings"} waiting for approval
                            </p>
                            <p className="text-xs text-amber-800">
                                Review and approve or reject seller submissions so they can go live.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/dashboard/admin/listings"
                        className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700"
                    >
                        Review Pending
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Total Users
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : stats.totalUsers}
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Sellers
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : stats.totalSellers}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {stats.approvedSellers} approved • {stats.pendingSellers} pending
                    </p>
                </div>

                <div
                    className={`rounded-3xl border p-5 shadow-sm ${!loading && stats.pendingListings > 0
                            ? "border-amber-300/90 bg-amber-50/40"
                            : "border-slate-200/80 bg-white"
                        }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Listings
                        </p>
                        {!loading && stats.pendingListings > 0 && (
                            <Link
                                href="/dashboard/admin/listings"
                                className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums hover:bg-amber-600"
                            >
                                {stats.pendingListings} pending
                            </Link>
                        )}
                    </div>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : stats.totalListings}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {stats.activeListings} active • {stats.soldListings} sold
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Total Orders
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : stats.totalOrders}
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Completed Sales
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : stats.completedSales}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {loading
                            ? "..."
                            : `৳${stats.completedRevenue.toLocaleString()} delivered`}
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Total Revenue
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
                        {loading ? "..." : `৳${stats.totalRevenue.toLocaleString()}`}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        All paid orders
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7">
                    <h2 className="text-base font-semibold text-slate-900">
                        Monthly Listing &amp; Order Trends
                    </h2>
                    {stats.monthlyTrends.length === 0 ? (
                        <p className="mt-4 text-sm text-slate-500">
                            No monthly trend buckets returned yet.
                        </p>
                    ) : (
                        <div className="mt-4 space-y-2.5">
                            {stats.monthlyTrends.map((row) => (
                                <div
                                    key={row.month}
                                    className="flex items-center justify-between rounded-2xl border border-slate-100 px-4 py-3 text-sm"
                                >
                                    <span className="font-medium text-slate-800">{row.month}</span>
                                    <span className="text-xs text-slate-500 tabular-nums">
                                        Listings: {row.listings || 0} • Orders: {row.orders || 0}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5">
                    <h2 className="text-base font-semibold text-slate-900">
                        Moderation Shortcuts
                    </h2>
                    <Link
                        href="/dashboard/admin/sellers"
                        className="block rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                        Review Seller Applications
                    </Link>
                    <Link
                        href="/dashboard/admin/listings"
                        className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                        <span>Moderate Pending Listings</span>
                        {!loading && stats.pendingListings > 0 && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 tabular-nums">
                                {stats.pendingListings}
                            </span>
                        )}
                    </Link>
                    <Link
                        href="/dashboard/admin/transactions"
                        className="block rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                        Inspect Payment Transactions
                    </Link>
                </div>
            </div>
        </DashboardShell>
    );
}