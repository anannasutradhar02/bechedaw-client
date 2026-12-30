"use client";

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

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [paymentFilter, setPaymentFilter] = useState("all");
    const [dateFilter, setDateFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);

    const loadOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await fetch(`${API_BASE}/admin/orders`, {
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
            const list = Array.isArray(data?.orders)
                ? data.orders
                : Array.isArray(data)
                    ? data
                    : [];
            setOrders(list);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load orders.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    const handleRefund = async (orderId, decision) => {
        try {
            setBusyId(orderId);
            setNotice("");
            setError("");
            const res = await fetch(
                `${API_BASE}/admin/orders/${orderId}/refund`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        ...getAuthHeaders(),
                    },
                    credentials: "include",
                    body: JSON.stringify({ decision }),
                }
            );
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Refund action failed.");
            setNotice(`Refund ${decision} processed.`);
            await loadOrders();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Action failed.");
        } finally {
            setBusyId(null);
        }
    };

    const filtered = orders.filter((o) => {
        const id = String(o._id || o.id || "").toLowerCase();
        const buyer = String(o.buyerName || o.buyerEmail || "").toLowerCase();
        const q = search.trim().toLowerCase();
        if (q && !id.includes(q) && !buyer.includes(q)) return false;
        if (statusFilter !== "all" && (o.status || "pending") !== statusFilter) {
            return false;
        }
        if (
            paymentFilter !== "all" &&
            (o.paymentStatus || "unpaid") !== paymentFilter
        ) {
            return false;
        }
        if (dateFilter) {
            const created = String(o.createdAt || "").slice(0, 10);
            if (created !== dateFilter) return false;
        }
        return true;
    });

    return (
        <DashboardShell
            role="admin"
            title="Manage Orders"
            subtitle="Search orders, filter by status or date, inspect details, and resolve refunds."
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
                        onClick={loadOrders}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
                <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search order ID or user..."
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-slate-400 focus:bg-white"
                />
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                >
                    <option value="all">All Order Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="refunded">Refunded</option>
                </select>
                <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                >
                    <option value="all">All Payments</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="paid">Paid</option>
                    <option value="refund_requested">Refund Requested</option>
                    <option value="refunded">Refunded</option>
                </select>
                <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                />
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Order</th>
                                <th className="px-5 py-3.5">Buyer / Seller</th>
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
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                                        No matching orders found.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((o) => {
                                    const id = o._id || o.id;
                                    const canRefund = o.paymentStatus === "refund_requested";
                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-mono text-xs text-slate-700">
                                                    #{String(id).slice(-8)}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {o.listingTitle || "Listing"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-700">
                                                {o.buyerName || o.buyerEmail || "Buyer"} →{" "}
                                                {o.sellerName || o.sellerEmail || "Seller"}
                                            </td>
                                            <td className="px-5 py-4 font-semibold tabular-nums">
                                                ৳{Number(o.amount ?? o.totalPrice ?? o.total ?? 0).toLocaleString()}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-xs text-slate-600">
                                                {o.paymentStatus || "unpaid"}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-xs text-slate-700">
                                                {o.status || "pending"}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedOrder(o)}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Details
                                                </button>
                                                {canRefund && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            disabled={busyId === id}
                                                            onClick={() => handleRefund(id, "approve")}
                                                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={busyId === id}
                                                            onClick={() => handleRefund(id, "reject")}
                                                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                                        >
                                                            Reject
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

            {selectedOrder && (
                <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                Order #{String(selectedOrder._id || selectedOrder.id)}
                            </h2>
                            <p className="text-xs text-slate-500">
                                {selectedOrder.listingTitle || "Listing"} • Status:{" "}
                                {selectedOrder.status || "pending"} • Payment:{" "}
                                {selectedOrder.paymentStatus || "unpaid"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedOrder(null)}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Close
                        </button>
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-3 text-xs text-slate-700 sm:grid-cols-2">
                        <p>
                            <span className="font-semibold text-slate-900">Buyer:</span>{" "}
                            {selectedOrder.buyerName || "—"} ({selectedOrder.buyerEmail || "—"})
                        </p>
                        <p>
                            <span className="font-semibold text-slate-900">Seller:</span>{" "}
                            {selectedOrder.sellerName || "—"} ({selectedOrder.sellerEmail || "—"})
                        </p>
                        <p>
                            <span className="font-semibold text-slate-900">Amount:</span> ৳
                            {Number(
                                selectedOrder.amount ??
                                selectedOrder.totalPrice ??
                                selectedOrder.total ??
                                0
                            ).toLocaleString()}
                        </p>
                        <p>
                            <span className="font-semibold text-slate-900">Created:</span>{" "}
                            {selectedOrder.createdAt
                                ? new Date(selectedOrder.createdAt).toLocaleString()
                                : "—"}
                        </p>
                    </div>
                </div>
            )}
        </DashboardShell>
    );
}