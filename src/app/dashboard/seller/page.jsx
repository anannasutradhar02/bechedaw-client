"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import AccountPanel from "@/components/AccountPanel";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function toArray(value, keys = []) {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
        for (const key of keys) {
            if (Array.isArray(value[key])) return value[key];
        }
        if (Array.isArray(value.data)) return value.data;
    }
    return [];
}

export default function SellerDashboardPage() {
    const [state, setState] = useState({
        user: null,
        listings: [],
        sales: [],
        loading: true,
    });

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const token =
                    typeof window !== "undefined"
                        ? localStorage.getItem("bechedaw_token") || ""
                        : "";
                const headers = token ? { Authorization: `Bearer ${token}` } : {};

                const [meRes, sellerListingsRes, sellerSalesRes] = await Promise.all([
                    fetch(`${API_URL}/api/auth/me`, { credentials: "include", headers }),
                    fetch(`${API_URL}/api/seller/listings`, { credentials: "include", headers }),
                    fetch(`${API_URL}/api/seller/sales`, { credentials: "include", headers }),
                ]);

                const meJson = meRes.ok ? await meRes.json() : {};

                let cachedUser = null;
                if (typeof window !== "undefined") {
                    try {
                        const raw = localStorage.getItem("bechedaw_user");
                        if (raw) {
                            const parsed = JSON.parse(raw);
                            cachedUser = parsed?.user || parsed || null;
                        }
                    } catch {
                        cachedUser = null;
                    }
                }

                const resolvedUser =
                    meJson?.user || (meJson?.email ? meJson : null) || cachedUser;

                let listings = [];
                if (sellerListingsRes.ok) {
                    const listingsJson = await sellerListingsRes.json();
                    listings = toArray(listingsJson, ["listings", "items"]);
                } else if (resolvedUser?.email) {
                    const fallbackRes = await fetch(
                        `${API_URL}/api/listings?sellerEmail=${encodeURIComponent(
                            resolvedUser.email
                        )}`,
                        { credentials: "include", headers }
                    );
                    if (fallbackRes.ok) {
                        const fallbackJson = await fallbackRes.json();
                        listings = toArray(fallbackJson, ["listings", "items"]);
                    }
                }

                let sales = [];
                if (sellerSalesRes.ok) {
                    const salesJson = await sellerSalesRes.json();
                    sales = toArray(salesJson, ["orders", "sales", "items"]);
                } else {
                    const fallbackSalesRes = await fetch(`${API_URL}/api/orders/seller-orders`, {
                        credentials: "include",
                        headers,
                    });
                    if (fallbackSalesRes.ok) {
                        const fallbackSalesJson = await fallbackSalesRes.json();
                        sales = toArray(fallbackSalesJson, ["orders", "sales", "items"]);
                    }
                }

                if (active) {
                    setState({
                        user: resolvedUser,
                        listings,
                        sales,
                        loading: false,
                    });
                }
            } catch {
                if (active) setState((prev) => ({ ...prev, loading: false }));
            }
        })();

        return () => {
            active = false;
        };
    }, []);

    const listings = toArray(state.listings, ["listings", "items"]);
    const sales = toArray(state.sales, ["orders", "sales", "items"]);

    const listingCounts = listings.reduce(
        (acc, item) => {
            acc.total += 1;
            if (item?.status === "pending") acc.pending += 1;
            if (item?.status === "sold") acc.sold += 1;
            if (item?.status === "approved" || item?.status === "active") acc.active += 1;
            return acc;
        },
        { total: 0, active: 0, pending: 0, sold: 0 }
    );

    const revenue = sales.reduce(
        (sum, o) =>
            o?.paymentStatus === "paid"
                ? sum + Number(o?.amount ?? o?.totalPrice ?? o?.total ?? 0)
                : sum,
        0
    );

    const pendingShipments = sales.filter(
        (o) => o?.paymentStatus === "paid" && o?.status === "confirmed"
    ).length;

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="Seller Dashboard"
            subtitle="Monitor listings, revenue, pending shipments, and incoming buyer orders."
            user={state.user}
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Total Listings
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {state.loading ? "..." : listingCounts.total}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {listingCounts.active} active • {listingCounts.pending} pending • {listingCounts.sold} sold
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Orders Received
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {state.loading ? "..." : sales.length}
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Sales Revenue
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {state.loading ? "..." : `৳${revenue.toLocaleString()}`}
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Pending Shipments
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-amber-600">
                        {state.loading ? "..." : pendingShipments}
                    </p>
                </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-slate-900">
                        Recent Orders
                    </h2>
                    <div className="flex gap-2">
                        <Link
                            href="/dashboard/seller/listings/create"
                            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                            Create Listing
                        </Link>
                        <Link
                            href="/dashboard/seller/sales"
                            className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Manage Sales
                        </Link>
                    </div>
                </div>

                <div className="mt-4 space-y-3">
                    {sales.length === 0 ? (
                        <p className="text-sm text-slate-500">No orders received yet.</p>
                    ) : (
                        sales.slice(0, 5).map((order) => {
                            const id = order._id || order.id;
                            const amount = Number(
                                order.amount ?? order.totalPrice ?? order.total ?? 0
                            );
                            return (
                                <div
                                    key={id}
                                    className="flex items-center justify-between rounded-2xl border border-slate-100 p-3.5"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">
                                            {order.listingTitle || order.title || `Order #${String(id).slice(-6)}`}
                                        </p>
                                        <p className="text-xs capitalize text-slate-500">
                                            Buyer: {order.buyerName || "Buyer"} • {order.paymentStatus || "unpaid"} • {order.status || "pending"}
                                        </p>
                                    </div>
                                    <span className="text-sm font-bold tabular-nums text-slate-900">
                                        ৳{amount.toLocaleString()}
                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            <AccountPanel mode="seller" initialUser={state.user} />
        </DashboardShell>
    );
}