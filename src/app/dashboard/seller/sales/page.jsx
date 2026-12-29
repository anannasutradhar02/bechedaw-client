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

export default function SellerSalesPage() {
    const [orders, setOrders] = useState([]);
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

            let res = await fetch(`${API_URL}/api/orders/seller-orders`, {
                credentials: "include",
                cache: "no-store",
                headers,
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/seller/sales`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                });
            }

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

            const headers = {
                "Content-Type": "application/json",
                ...getAuthHeaders(),
            };

            let res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
                method: "PATCH",
                headers,
                credentials: "include",
                body: JSON.stringify({ status: nextStatus }),
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/seller/sales/${orderId}/status`, {
                    method: "PATCH",
                    headers,
                    credentials: "include",
                    body: JSON.stringify({ status: nextStatus }),
                });
            }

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

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="My Sales"
            subtitle="Fulfill paid orders, mark shipments, and track buyer delivery confirmation."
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
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                                        No sales recorded yet.
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => {
                                    const id = order._id || order.id;
                                    const amount = Number(
                                        order.amount ?? order.totalPrice ?? order.total ?? 0
                                    );
                                    const canShip =
                                        order.paymentStatus === "paid" && order.status === "confirmed";
                                    const canDeliver = order.status === "shipped";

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
                                                {order.status || "pending"}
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