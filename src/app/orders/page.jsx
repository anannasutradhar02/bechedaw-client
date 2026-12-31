"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getAuthToken } from "@/lib/auth-client";

const RAW_API_URL =
    process.env.NEXT_PUBLIC_API_URL || "https://bechedaw-server-fawn.vercel.app";
const API_URL = String(RAW_API_URL).replace(/\/+$/, "").replace(/\/api$/, "");

const STATUS_BADGE = {
    pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    confirmed: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20",
    shipped: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20",
    delivered: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    cancelled: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
    refunded: "bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-600/20",
};

export default function BuyerOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [activeTab, setActiveTab] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [payingId, setPayingId] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [payOrderId, setPayOrderId] = useState("");
    const autoPayTriggeredRef = useRef(false);

    const authHeaders = () => {
        const token = getAuthToken();
        return {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
    };

    const loadOrders = async () => {
        try {
            setLoading(true);
            setError("");

            const res = await fetch(`${API_URL}/api/orders/me`, {
                credentials: "include",
                headers: authHeaders(),
            });

            if (!res.ok) {
                throw new Error(
                    "Orders load করা যায়নি। সাইন-ইন করা আছে কি না চেক করো।"
                );
            }

            const data = await res.json();
            const list = data.orders || data || [];
            setOrders(list);
            return list;
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
            return [];
        } finally {
            setLoading(false);
        }
    };

    const handlePayNow = async (orderId) => {
        try {
            setPayingId(orderId);
            const res = await fetch(`${API_URL}/api/payments/stripe/checkout`, {
                method: "POST",
                headers: authHeaders(),
                credentials: "include",
                body: JSON.stringify({ orderId }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Payment initiation failed.");
            }

            if (data.url || data.gatewayUrl || data.paymentUrl) {
                window.location.href = data.url || data.gatewayUrl || data.paymentUrl;
                return;
            }

            await loadOrders();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Payment failed");
        } finally {
            setPayingId(null);
        }
    };

    useEffect(() => {
        let targetId = "";
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            targetId = params.get("payOrderId") || "";
            setPayOrderId(targetId);
        }

        loadOrders().then((list) => {
            if (typeof window === "undefined") return;
            if (!targetId || autoPayTriggeredRef.current) return;

            const matchedOrder = list.find(
                (o) => String(o._id || o.id) === String(targetId)
            );
            if (
                matchedOrder &&
                matchedOrder.paymentStatus !== "paid" &&
                !["cancelled", "refunded"].includes(
                    String(matchedOrder.status || "").toLowerCase()
                )
            ) {
                autoPayTriggeredRef.current = true;
                const nextUrl = new URL(window.location.href);
                nextUrl.searchParams.delete("payOrderId");
                window.history.replaceState({}, "", nextUrl.toString());
                handlePayNow(matchedOrder._id || matchedOrder.id);
            }
        });
    }, []);

    const handleStatusChange = async (orderId, action) => {
        try {
            setBusyId(orderId);
            const endpoint =
                action === "cancel"
                    ? `${API_URL}/api/orders/${orderId}/cancel`
                    : action === "ship"
                        ? `${API_URL}/api/orders/${orderId}/ship`
                        : `${API_URL}/api/orders/${orderId}/deliver`;

            const res = await fetch(endpoint, {
                method: "PATCH",
                headers: authHeaders(),
                credentials: "include",
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Status update failed");
            await loadOrders();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Status update failed");
        } finally {
            setBusyId(null);
        }
    };

    const handleRefund = async (orderId) => {
        const reason = window.prompt("Refund reason:", "Customer requested refund");
        if (reason === null) return;

        try {
            setBusyId(orderId);
            const res = await fetch(`${API_URL}/api/orders/${orderId}/refund`, {
                method: "POST",
                headers: authHeaders(),
                credentials: "include",
                body: JSON.stringify({ reason }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Refund failed");
            await loadOrders();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Refund failed");
        } finally {
            setBusyId(null);
        }
    };

    const filteredOrders = orders.filter((order) => {
        if (activeTab === "unpaid") return order.paymentStatus !== "paid";
        if (activeTab === "active") {
            return !["delivered", "cancelled", "refunded"].includes(order.status);
        }
        if (activeTab === "completed") return order.status === "delivered";
        if (activeTab === "refunded") {
            return ["cancelled", "refunded"].includes(order.status);
        }
        return true;
    });

    const totalSpent = orders
        .filter((o) => o.paymentStatus === "paid")
        .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);

    if (loading) {
        return (
            <div className="min-h-[70vh] bg-slate-50/70 px-4 py-10 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
                    <div className="h-28 rounded-3xl bg-slate-200" />
                    <div className="h-80 rounded-3xl bg-slate-200" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50/80 text-slate-900">
            <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700 ring-1 ring-inset ring-sky-600/20">
                            Buyer Order Hub
                        </span>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                            My Orders
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Track deliveries, settle unpaid checkouts, and request refunds.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-2.5 text-right">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                Total Paid
                            </p>
                            <p className="text-lg font-bold text-emerald-800">
                                ৳{totalSpent.toLocaleString()}
                            </p>
                        </div>
                        <Link
                            href="/listings"
                            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
                        >
                            Browse Items
                        </Link>
                    </div>
                </div>

                {payOrderId && payingId === payOrderId && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900">
                        Opening Stripe checkout for order #{String(payOrderId).slice(-6)}...
                    </div>
                )}

                {error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
                        {error}
                    </div>
                )}

                <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-lg font-semibold text-slate-900">Order History</h2>

                        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
                            {[
                                { key: "all", label: "All" },
                                { key: "unpaid", label: "Unpaid" },
                                { key: "active", label: "In Transit" },
                                { key: "completed", label: "Delivered" },
                                { key: "refunded", label: "Cancelled / Refunded" },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${activeTab === tab.key
                                        ? "bg-white text-slate-900 shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {filteredOrders.map((order) => {
                            const id = order._id || order.id;
                            const status = String(order.status || "pending").toLowerCase();
                            const isPaid = order.paymentStatus === "paid";
                            const isBusy = payingId === id || busyId === id;
                            const isHighlighted = payOrderId && String(id) === String(payOrderId);

                            return (
                                <div
                                    key={id}
                                    className={`flex flex-col gap-4 px-6 py-5 transition sm:flex-row sm:items-center sm:justify-between ${isHighlighted
                                        ? "bg-emerald-50/60 ring-1 ring-inset ring-emerald-200"
                                        : "hover:bg-slate-50/60"
                                        }`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs text-slate-400">
                                                #{String(id).slice(-6)}
                                            </span>
                                            <h3 className="text-base font-semibold text-slate-900">
                                                {order.listingTitle || order.title || "Marketplace Item"}
                                            </h3>
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[status] || "bg-slate-100 text-slate-600"
                                                    }`}
                                            >
                                                {status}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500">
                                            Payment:{" "}
                                            <span
                                                className={`font-semibold capitalize ${isPaid ? "text-emerald-700" : "text-amber-700"
                                                    }`}
                                            >
                                                {order.paymentStatus || "unpaid"}
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                                        <div className="mr-2 text-right">
                                            <p className="text-xs text-slate-400">Total</p>
                                            <p className="text-lg font-bold text-slate-900">
                                                ৳{Number(order.totalPrice || 0).toLocaleString()}
                                            </p>
                                        </div>

                                        {!isPaid && status === "pending" && (
                                            <>
                                                <button
                                                    disabled={isBusy}
                                                    onClick={() => handlePayNow(id)}
                                                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                                                >
                                                    {payingId === id ? "Redirecting..." : "Pay Now"}
                                                </button>
                                                <button
                                                    disabled={isBusy}
                                                    onClick={() => handleStatusChange(id, "cancel")}
                                                    className="rounded-xl bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-300 disabled:opacity-50"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}

                                        {status === "confirmed" && (
                                            <button
                                                disabled={isBusy}
                                                onClick={() => handleStatusChange(id, "ship")}
                                                className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                            >
                                                Mark Shipped
                                            </button>
                                        )}

                                        {status === "shipped" && (
                                            <button
                                                disabled={isBusy}
                                                onClick={() => handleStatusChange(id, "deliver")}
                                                className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
                                            >
                                                Mark Delivered
                                            </button>
                                        )}

                                        {isPaid && !["cancelled", "refunded"].includes(status) && (
                                            <button
                                                disabled={isBusy}
                                                onClick={() => handleRefund(id)}
                                                className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                                            >
                                                Refund
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {filteredOrders.length === 0 && (
                            <div className="px-6 py-12 text-center text-sm text-slate-400">
                                No orders in this filter.
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}