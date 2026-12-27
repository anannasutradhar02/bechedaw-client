"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export default function SellerDashboardPage() {
    const [overview, setOverview] = useState(null);
    const [listings, setListings] = useState([]);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyKey, setBusyKey] = useState(null);

    const loadSellerData = async () => {
        try {
            setLoading(true);
            setError("");

            const [overviewRes, listingsRes, ordersRes] = await Promise.all([
                fetch(`${API_URL}/api/analytics/seller-overview`, {
                    credentials: "include",
                }),
                fetch(`${API_URL}/api/listings/seller`, {
                    credentials: "include",
                }),
                fetch(`${API_URL}/api/orders/seller`, {
                    credentials: "include",
                }),
            ]);

            if (!overviewRes.ok) {
                throw new Error(
                    "Seller dashboard load করা যায়নি। Approved seller অ্যাকাউন্ট দিয়ে সাইন-ইন আছে কি না চেক করো।"
                );
            }

            const overviewData = await overviewRes.json();
            setOverview(overviewData);

            if (listingsRes.ok) {
                const listingsData = await listingsRes.json();
                setListings(listingsData.listings || listingsData || []);
            }

            if (ordersRes.ok) {
                const ordersData = await ordersRes.json();
                setOrders(ordersData.orders || ordersData || []);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSellerData();
    }, []);

    const handleOrderStatusChange = async (orderId, status) => {
        try {
            setBusyKey(`order-${orderId}`);
            const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ status }),
            });

            if (!res.ok) throw new Error("Order status update failed");
            await loadSellerData();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Update failed");
        } finally {
            setBusyKey(null);
        }
    };

    const handleDeleteListing = async (listingId) => {
        try {
            setBusyKey(`listing-${listingId}`);
            const res = await fetch(`${API_URL}/api/listings/${listingId}`, {
                method: "DELETE",
                credentials: "include",
            });

            if (!res.ok) throw new Error("Failed to delete listing");
            await loadSellerData();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Delete failed");
        } finally {
            setBusyKey(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[70vh] bg-slate-50/70 p-6 md:p-10">
                <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
                    <div className="h-9 w-64 rounded-xl bg-slate-200" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="h-28 rounded-2xl bg-slate-200" />
                        <div className="h-28 rounded-2xl bg-slate-200" />
                        <div className="h-28 rounded-2xl bg-slate-200" />
                    </div>
                    <div className="h-80 rounded-2xl bg-slate-200" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-[60vh] bg-slate-50/70 p-6 md:p-10">
                <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-rose-50/80 p-6 text-rose-900 shadow-sm">
                    <h2 className="text-lg font-semibold">Access issue</h2>
                    <p className="mt-1 text-sm text-rose-700">{error}</p>
                    <button
                        onClick={loadSellerData}
                        className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50/80 text-slate-900">
            <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            Bechedaw Seller Studio
                        </span>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Seller Dashboard
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Track paid sales, manage your pre-owned listings, and fulfill incoming orders.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            onClick={loadSellerData}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                            Refresh
                        </button>
                        <Link
                            href="/listings/create"
                            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
                        >
                            + New Listing
                        </Link>
                    </div>
                </div>

                {/* KPI Cards */}
                {overview && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Active Listings
                            </p>
                            <p className="mt-2 text-3xl font-bold text-slate-900">
                                {overview.myListingsCount ?? 0}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Items published under your shop</p>
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Total Orders
                            </p>
                            <p className="mt-2 text-3xl font-bold text-slate-900">
                                {overview.totalOrders ?? 0}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">All buyer requests received</p>
                        </div>

                        <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/70 to-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700/80">
                                Paid Sales
                            </p>
                            <p className="mt-2 text-3xl font-bold text-emerald-700">
                                ৳{Number(overview.totalSales || 0).toLocaleString()}
                            </p>
                            <p className="mt-1 text-xs text-emerald-700/70">Confirmed & settled earnings</p>
                        </div>
                    </div>
                )}

                {/* Incoming Orders */}
                <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">Incoming Orders</h2>
                            <p className="text-xs text-slate-500">Update fulfillment status as you pack or ship</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                            {orders.length} orders
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-6 py-3.5">Order</th>
                                    <th className="px-6 py-3.5">Buyer</th>
                                    <th className="px-6 py-3.5">Total</th>
                                    <th className="px-6 py-3.5">Payment</th>
                                    <th className="px-6 py-3.5">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {orders.map((order) => {
                                    const id = order._id || order.id;
                                    return (
                                        <tr key={id} className="transition hover:bg-slate-50/60">
                                            <td className="px-6 py-4 font-mono text-xs text-slate-600">
                                                #{String(id).slice(-6)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-slate-900">
                                                    {order.buyerName || order.buyerEmail || "Buyer"}
                                                </div>
                                                {order.buyerEmail && order.buyerName && (
                                                    <div className="text-xs text-slate-400">{order.buyerEmail}</div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-slate-900">
                                                ৳{Number(order.totalPrice || 0).toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${order.paymentStatus === "paid"
                                                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                                                            : "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20"
                                                        }`}
                                                >
                                                    {order.paymentStatus || "unpaid"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <select
                                                    disabled={busyKey === `order-${id}`}
                                                    value={order.status || "pending"}
                                                    onChange={(e) => handleOrderStatusChange(id, e.target.value)}
                                                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs outline-none transition focus:border-slate-400"
                                                >
                                                    {ORDER_STATUSES.map((st) => (
                                                        <option key={st} value={st}>
                                                            {st}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {orders.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-400">
                                            No orders yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* My Listings */}
                <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">My Listings</h2>
                            <p className="text-xs text-slate-500">Review pricing, approval status, or remove sold items</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                            {listings.length} items
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-6 py-3.5">Item</th>
                                    <th className="px-6 py-3.5">Category</th>
                                    <th className="px-6 py-3.5">Price</th>
                                    <th className="px-6 py-3.5">Status</th>
                                    <th className="px-6 py-3.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {listings.map((item) => {
                                    const id = item._id || item.id;
                                    return (
                                        <tr key={id} className="transition hover:bg-slate-50/60">
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-slate-900">{item.title}</div>
                                                {item.condition && (
                                                    <div className="text-xs capitalize text-slate-400">
                                                        {item.condition}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 capitalize text-slate-600">
                                                {item.category || "—"}
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-slate-900">
                                                ৳{Number(item.price || 0).toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${item.status === "approved" || item.status === "active"
                                                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                                                            : item.status === "pending"
                                                                ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20"
                                                                : "bg-slate-100 text-slate-600"
                                                        }`}
                                                >
                                                    {item.status || "pending"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    disabled={busyKey === `listing-${id}`}
                                                    onClick={() => handleDeleteListing(id)}
                                                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {listings.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-400">
                                            You haven&apos;t posted any listings yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
}