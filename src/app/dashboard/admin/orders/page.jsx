"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [paymentFilter, setPaymentFilter] = useState("all");
    const [dateFilter, setDateFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");

    const loadOrders = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/api/admin/orders`, {
                credentials: "include",
            });
            if (!res.ok) return;
            const data = await res.json();
            setOrders(data.orders || data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrders();
    }, []);

    const handleRefund = async (orderId, decision) => {
        try {
            setBusyId(orderId);
            setNotice("");
            const res = await fetch(
                `${API_URL}/api/admin/orders/${orderId}/refund`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ decision }),
                }
            );
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Refund action failed.");
            setNotice(`Refund ${decision} processed.`);
            await loadOrders();
        } catch (err) {
            setNotice(err instanceof Error ? err.message : "Action failed.");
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
                                <th className="px-5 py-3.5 text-right">Refund</th>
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
                                                {o.buyerName || "Buyer"} → {o.sellerName || "Seller"}
                                            </td>
                                            <td className="px-5 py-4 font-semibold tabular-nums">
                                                ৳{Number(o.amount || o.total || 0).toLocaleString()}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-xs text-slate-600">
                                                {o.paymentStatus || "unpaid"}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-xs text-slate-700">
                                                {o.status || "pending"}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                {canRefund ? (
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
                                                ) : (
                                                    <span className="text-xs text-slate-400">—</span>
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