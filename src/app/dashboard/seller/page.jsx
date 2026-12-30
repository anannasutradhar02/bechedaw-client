"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import AccountPanel from "@/components/AccountPanel";

const RAW_API_URL =
    process.env.NEXT_PUBLIC_API_URL || "https://bechedaw-server-fawn.vercel.app";
const API_URL = String(RAW_API_URL).replace(/\/+$/, "").replace(/\/api$/, "");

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

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token = localStorage.getItem("bechedaw_token") || "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function SellerDashboardPage() {
    const [state, setState] = useState({
        user: null,
        listings: [],
        sales: [],
        loading: true,
    });
    const [busyOrderId, setBusyOrderId] = useState(null);
    const [busyAction, setBusyAction] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const loadDashboardData = useCallback(async () => {
        try {
            const headers = getAuthHeaders();

            const [meRes, listingsRes, salesRes] = await Promise.all([
                fetch(`${API_URL}/api/auth/me`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                }),
                fetch(`${API_URL}/api/listings/mine`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                }),
                fetch(`${API_URL}/api/orders/seller-orders`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                }),
            ]);

            const meJson = meRes.ok ? await meRes.json() : {};
            const listingsJson = listingsRes.ok ? await listingsRes.json() : {};
            const salesJson = salesRes.ok ? await salesRes.json() : {};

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

            setState({
                user: resolvedUser,
                listings: toArray(listingsJson, ["listings", "items"]),
                sales: toArray(salesJson, ["orders", "sales", "items"]),
                loading: false,
            });
        } catch {
            setState((prev) => ({ ...prev, loading: false }));
        }
    }, []);

    useEffect(() => {
        let active = true;
        loadDashboardData().catch(() => {
            if (active) setState((prev) => ({ ...prev, loading: false }));
        });
        return () => {
            active = false;
        };
    }, [loadDashboardData]);

    const handleQuickShip = async (orderId) => {
        try {
            setBusyOrderId(orderId);
            setBusyAction("ship");
            setNotice("");
            setError("");

            const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify({ status: "shipped" }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to mark order as shipped.");
            }

            setNotice("Order marked as shipped.");
            await loadDashboardData();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update shipment.");
        } finally {
            setBusyOrderId(null);
            setBusyAction("");
        }
    };

    const handleRefundOrder = async (orderId) => {
        const reason = window.prompt(
            "Refund reason (optional):",
            "Seller initiated refund"
        );
        if (reason === null) return;

        try {
            setBusyOrderId(orderId);
            setBusyAction("refund");
            setNotice("");
            setError("");

            const res = await fetch(`${API_URL}/api/orders/${orderId}/refund`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify({ reason: reason.trim() || "Seller initiated refund" }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to refund order.");
            }

            setNotice("Order refunded and listing availability restored.");
            await loadDashboardData();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to refund order.");
        } finally {
            setBusyOrderId(null);
            setBusyAction("");
        }
    };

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

    const pendingShipmentOrders = sales.filter((o) => {
        const st = String(o?.status || "").toLowerCase();
        return o?.paymentStatus === "paid" && ["pending", "confirmed"].includes(st);
    });
    const pendingShipments = pendingShipmentOrders.length;

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="Seller Dashboard"
            subtitle="Monitor listings, revenue, pending shipments, and incoming buyer orders."
            user={state.user}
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

            {!state.loading && pendingShipments > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300 bg-amber-50 px-6 py-4 shadow-sm">
                    <div className="flex items-center gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-base font-extrabold text-white tabular-nums">
                            {pendingShipments}
                        </span>
                        <div>
                            <p className="text-sm font-bold text-amber-950">
                                {pendingShipments} paid {pendingShipments === 1 ? "order" : "orders"} ready to ship
                            </p>
                            <p className="text-xs text-amber-800">
                                Buyers have confirmed payment. Mark them shipped from Recent Orders or My Sales.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/dashboard/seller/sales"
                        className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
                    >
                        Ship Orders
                    </Link>
                </div>
            )}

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

                <Link
                    href="/dashboard/seller/sales"
                    className={`rounded-3xl border p-5 shadow-sm transition ${!state.loading && pendingShipments > 0
                        ? "border-amber-300 bg-amber-50/50 hover:bg-amber-50"
                        : "border-slate-200/80 bg-white hover:bg-slate-50"
                        }`}
                >
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Pending Shipments
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-amber-600">
                        {state.loading ? "..." : pendingShipments}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-amber-800">
                        Open My Sales →
                    </p>
                </Link>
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
                            const status = String(order.status || "pending").toLowerCase();
                            const paymentStatus = String(order.paymentStatus || "unpaid").toLowerCase();
                            const isBusy = busyOrderId === id;
                            const canShip =
                                paymentStatus === "paid" &&
                                ["pending", "confirmed"].includes(status);
                            const canRefund =
                                !["cancelled", "refunded"].includes(status) &&
                                paymentStatus !== "refunded";

                            return (
                                <div
                                    key={id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-3.5"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">
                                            {order.listingTitle || order.title || `Order #${String(id).slice(-6)}`}
                                        </p>
                                        <p className="text-xs capitalize text-slate-500">
                                            Buyer: {order.buyerName || "Buyer"} • {paymentStatus} • {status}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        {canShip && (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleQuickShip(id)}
                                                className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                                            >
                                                {isBusy && busyAction === "ship" ? "Shipping..." : "Mark Shipped"}
                                            </button>
                                        )}
                                        {canRefund && (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleRefundOrder(id)}
                                                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                                            >
                                                {isBusy && busyAction === "refund" ? "Refunding..." : "Refund"}
                                            </button>
                                        )}
                                        <span className="text-sm font-bold tabular-nums text-slate-900">
                                            ৳{amount.toLocaleString()}
                                        </span>
                                    </div>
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