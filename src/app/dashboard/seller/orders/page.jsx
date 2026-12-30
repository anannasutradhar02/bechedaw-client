"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import OrderReceiptButton from "@/components/OrderReceiptButton";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function SellerOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await fetch(`${API_URL}/api/orders/seller-orders`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load seller orders (${res.status})`);
            }
            const list = Array.isArray(data?.orders)
                ? data.orders
                : Array.isArray(data)
                    ? data
                    : [];
            setOrders(list);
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

    const updateStatus = async (orderId, status) => {
        try {
            setBusyId(orderId);
            setNotice("");
            setError("");
            const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify({ status }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Could not update order status.");
            }
            setNotice(`Order marked as ${status}.`);
            await fetchOrders();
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
            title="Seller Orders"
            subtitle="Track incoming buyer orders, payment status, and fulfillment stages."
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
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                                        No orders received yet.
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => {
                                    const id = order._id || order.id;
                                    const amount = Number(
                                        order.amount ?? order.totalPrice ?? order.total ?? 0
                                    );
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
                                                {status}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                <OrderReceiptButton
                                                    order={order}
                                                    onBlockedPopup={(msg) => setNotice(msg)}
                                                />
                                                {canShip && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => updateStatus(id, "shipped")}
                                                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                                    >
                                                        Mark Shipped
                                                    </button>
                                                )}
                                                {canDeliver && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => updateStatus(id, "delivered")}
                                                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                    >
                                                        Mark Delivered
                                                    </button>
                                                )}
                                                <Link
                                                    href={`/dashboard/user/orders/${id}`}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    View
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