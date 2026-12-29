"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token = localStorage.getItem("bechedaw_token") || "";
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
        totalRevenue: 0,
        monthlyTrends: [],
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const res = await fetch(`${API_URL}/api/admin/stats`, {
                    credentials: "include",
                    cache: "no-store",
                    headers: getAuthHeaders(),
                });
                if (!res.ok) return;
                const data = await res.json();
                const s = data.stats || data;
                if (active) {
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
                        totalRevenue: Number(s.totalRevenue || 0),
                        monthlyTrends: Array.isArray(s.monthlyTrends) ? s.monthlyTrends : [],
                    });
                }
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, []);

    return (
        <DashboardShell
            role="admin"
            title="Admin Overview"
            subtitle="MongoDB aggregation metrics across users, sellers, listings, orders, and revenue."
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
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

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Listings
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : stats.totalListings}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {stats.activeListings} active • {stats.pendingListings} pending • {stats.soldListings} sold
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
                        Total Revenue
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
                        {loading ? "..." : `৳${stats.totalRevenue.toLocaleString()}`}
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
                        className="block rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                        Moderate Pending Listings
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