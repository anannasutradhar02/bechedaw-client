"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const TABS = [
    { key: "fulfill", label: "To Fulfill" },
    { key: "completed", label: "Completed Sales" },
    { key: "closed", label: "Unpaid / Cancelled" },
    { key: "all", label: "All Orders" },
];

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function getOrderAmount(order) {
    return Number(order?.amount ?? order?.totalPrice ?? order?.total ?? 0);
}

function isCompletedSale(order) {
    const status = String(order?.status || "").toLowerCase();
    return order?.paymentStatus === "paid" && status === "delivered";
}

function isToFulfill(order) {
    const status = String(order?.status || "").toLowerCase();
    return (
        order?.paymentStatus === "paid" &&
        status !== "delivered" &&
        status !== "cancelled"
    );
}

export default function SellerSalesPage() {
    const [orders, setOrders] = useState([]);
    const [activeTab, setActiveTab] = useState("fulfill");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const fetchSales = async () => {
        try {
            setLoading(true);
            setError("");

            const headers = {
                ...getAuthHeaders(),
                "Cache-Control": "no-cache",
            };

            const res = await fetch(`${API_URL}/api/orders/seller-orders`, {
                credentials: "include",
                cache: "no-store",
                headers,
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load sales (${res.status})`);
            }

            const list = Array.isArray(data?.orders)
                ? data.orders
                : Array.isArray(data?.sales)
                    ? data.sales
                    : Array.isArray(data)
                        ? data
                        : [];
            setOrders(list);
        } catch (err) {
            setOrders([]);
            setError(err instanceof Error ? err.message : "Could not load sales.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSales();
    }, []);

    const updateOrderStatus = async (orderId, nextStatus) => {
        try {
            setBusyId(orderId);
            setNotice("");
            setError("");

            const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                credentials: "include",
                body: JSON.stringify({ status: nextStatus }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Status update failed.");
            setNotice(`Order marked as ${nextStatus}.`);
            await fetchSales();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed.");
        } finally {
            setBusyId(null);
        }
    };

    const summary = useMemo(() => {
        const completedOrders = orders.filter(isCompletedSale);
        const fulfillOrders = orders.filter(isToFulfill);
        const closedOrders = orders.filter(
            (o) => !isCompletedSale(o) && !isToFulfill(o)
        );

        const completedRevenue = completedOrders.reduce(
            (sum, o) => sum + getOrderAmount(o),
            0
        );

        return {
            completedCount: completedOrders.length,
            completedRevenue,
            fulfillCount: fulfillOrders.length,
            closedCount: closedOrders.length,
            allCount: orders.length,
        };
    }, [orders]);

    const visibleOrders = useMemo(() => {
        if (activeTab === "completed") return orders.filter(isCompletedSale);
        if (activeTab === "fulfill") return orders.filter(isToFulfill);
        if (activeTab === "closed") {
            return orders.filter((o) => !isCompletedSale(o) && !isToFulfill(o));
        }
        return orders;
    }, [orders, activeTab]);

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="My Sales"
            subtitle="Completed sales count only paid and delivered orders. Unpaid or cancelled orders are separated."
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/60 p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                        Completed Sales
                    </p>
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                        ৳{summary.completedRevenue.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-emerald-800">
                        {summary.completedCount} paid &amp; delivered orders
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        To Fulfill
                    </p>
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                        {summary.fulfillCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Paid orders awaiting shipment or delivery
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Unpaid / Cancelled
                    </p>
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                        {summary.closedCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Excluded from completed sales revenue
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                {TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const count =
                        tab.key === "completed"
                            ? summary.completedCount
                            : tab.key === "fulfill"
                                ? summary.fulfillCount
                                : tab.key === "closed"
                                    ? summary.closedCount
                                    : summary.allCount;

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${isActive
                                ? "bg-slate-900 text-white"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${isActive
                                    ? "bg-white/20 text-white"
                                    : "bg-slate-100 text-slate-700"
                                    }`}
                            >
                                {loading ? "—" : count}
                            </span>
                        </button>
                    );
                })}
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
                        onClick={fetchSales}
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
                                <th className="px-5 py-3.5">Order ID</th>
                                <th className="px-5 py-3.5">Buyer</th>
                                <th className="px-5 py-3.5">Amount</th>
                                <th className="px-5 py-3.5">Payment</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                                        Loading sales...
                                    </td>
                                </tr>
                            ) : visibleOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                                        No orders in this tab.
                                    </td>
                                </tr>
                            ) : (
                                visibleOrders.map((order) => {
                                    const id = order._id || order.id;
                                    const amount = getOrderAmount(order);
                                    const status = String(order.status || "pending").toLowerCase();
                                    const isPaid = order.paymentStatus === "paid";
                                    const canShip =
                                        isPaid && ["pending", "confirmed"].includes(status);
                                    const canDeliver =
                                        isPaid && ["confirmed", "shipped"].includes(status);

                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4 font-mono text-xs text-slate-600">
                                                #{String(id).slice(-8)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-slate-900">
                                                    {order.buyerName || order.buyerEmail || "Buyer"}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {order.listingTitle || order.title || "Item"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                                                ৳{amount.toLocaleString()}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-600">
                                                {order.paymentStatus || "unpaid"}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span>{status}</span>
                                                    {order.hasReview && (
                                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                                                            Reviewed
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                {canShip && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => updateOrderStatus(id, "shipped")}
                                                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                                    >
                                                        Mark Shipped
                                                    </button>
                                                )}
                                                {canDeliver && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => updateOrderStatus(id, "delivered")}
                                                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                    >
                                                        Mark Delivered
                                                    </button>
                                                )}
                                                <Link
                                                    href={`/dashboard/user/orders/${id}`}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Details
                                                </Link>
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