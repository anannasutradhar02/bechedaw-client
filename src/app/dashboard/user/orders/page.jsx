"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function UserOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [hideCancelled, setHideCancelled] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await fetch(`${API_URL}/api/orders/me`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load orders (${res.status})`);
            }

            setOrders(Array.isArray(data?.orders) ? data.orders : Array.isArray(data) ? data : []);
        } catch (err) {
            setOrders([]);
            setError(err instanceof Error ? err.message : "Could not load orders.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const visibleOrders = useMemo(() => {
        if (!hideCancelled) return orders;
        return orders.filter((o) => o.status !== "cancelled");
    }, [orders, hideCancelled]);

    const payWithStripe = async (order) => {
        const orderId = order._id || order.id;
        try {
            setBusyId(orderId);
            setNotice("");
            setError("");
            const res = await fetch(`${API_URL}/api/payments/stripe/checkout`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify({
                    orderId,
                    listingId: order.listingId,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.url) {
                throw new Error(data?.message || "Could not start Stripe checkout.");
            }
            window.location.href = data.url;
        } catch (err) {
            setError(err instanceof Error ? err.message : "Stripe checkout failed.");
        } finally {
            setBusyId(null);
        }
    };

    const cancelOrder = async (orderId) => {
        try {
            setBusyId(orderId);
            setNotice("");
            setError("");
            const res = await fetch(`${API_URL}/api/orders/${orderId}/cancel`, {
                method: "PATCH",
                credentials: "include",
                headers: getAuthHeaders(),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Could not cancel order.");
            }
            setNotice("Unpaid order cancelled.");
            await fetchOrders();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Cancel failed.");
        } finally {
            setBusyId(null);
        }
    };

    const markDelivered = async (orderId) => {
        try {
            setBusyId(orderId);
            setNotice("");
            setError("");
            const res = await fetch(`${API_URL}/api/orders/${orderId}/deliver`, {
                method: "PATCH",
                credentials: "include",
                headers: getAuthHeaders(),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Could not update order.");
            setNotice("Order marked as delivered. You can now leave a review.");
            await fetchOrders();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <DashboardShell
            role="user"
            title="My Orders"
            subtitle="Inspect order details, download receipts, confirm delivery, and leave reviews."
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
                        onClick={fetchOrders}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-medium text-slate-500">
                    Showing {visibleOrders.length} of {orders.length} orders
                </p>
                <button
                    type="button"
                    onClick={() => setHideCancelled((prev) => !prev)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    {hideCancelled ? "Show Cancelled Orders" : "Hide Cancelled Orders"}
                </button>
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Order ID</th>
                                <th className="px-5 py-3.5">Listing</th>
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
                                        Loading orders...
                                    </td>
                                </tr>
                            ) : visibleOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                                        No orders found.
                                    </td>
                                </tr>
                            ) : (
                                visibleOrders.map((order) => {
                                    const id = order._id || order.id;
                                    const amount = Number(
                                        order.amount ?? order.totalPrice ?? order.total ?? 0
                                    );
                                    const isPaid = order.paymentStatus === "paid";
                                    const isCancelled = order.status === "cancelled";
                                    const canCancel = !isPaid && !isCancelled;
                                    const canDeliver = order.status === "shipped" && isPaid;

                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4 font-mono text-xs text-slate-600">
                                                #{String(id).slice(-8)}
                                            </td>
                                            <td className="px-5 py-4 font-medium text-slate-900">
                                                {order.listingTitle || order.title || "Marketplace Item"}
                                            </td>
                                            <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                                                ৳{amount.toLocaleString()}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-600">
                                                {order.paymentStatus || "unpaid"}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${isCancelled
                                                            ? "bg-rose-50 text-rose-700"
                                                            : isPaid
                                                                ? "bg-emerald-50 text-emerald-700"
                                                                : "bg-amber-50 text-amber-700"
                                                        }`}
                                                >
                                                    {order.status || "pending"}
                                                </span>
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                <Link
                                                    href={`/dashboard/user/orders/${id}`}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Details
                                                </Link>
                                                {canCancel && amount > 0 && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => payWithStripe(order)}
                                                        className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                                    >
                                                        Pay
                                                    </button>
                                                )}
                                                {canCancel && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => cancelOrder(id)}
                                                        className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                                    >
                                                        Cancel
                                                    </button>
                                                )}
                                                {isPaid && (
                                                    <a
                                                        href={`${API_URL}/api/orders/${id}/receipt`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                    >
                                                        Receipt
                                                    </a>
                                                )}
                                                {canDeliver && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => markDelivered(id)}
                                                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                    >
                                                        Mark Delivered
                                                    </button>
                                                )}
                                                {order.status === "delivered" && !order.hasReview && (
                                                    <Link
                                                        href={`/dashboard/user/orders/${id}#review`}
                                                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                                    >
                                                        Review
                                                    </Link>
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