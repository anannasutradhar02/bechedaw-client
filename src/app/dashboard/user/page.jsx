"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import AccountPanel from "@/components/AccountPanel";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function UserDashboardPage() {
    const [data, setData] = useState({
        user: null,
        totalOrders: 0,
        totalSpent: 0,
        wishlistCount: 0,
        recentOrders: [],
        recentReviews: [],
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const token =
                    typeof window !== "undefined" ? localStorage.getItem("bechedaw_token") : "";
                const cachedUserRaw =
                    typeof window !== "undefined" ? localStorage.getItem("bechedaw_user") : "";
                let cachedUser = null;
                if (cachedUserRaw) {
                    try {
                        cachedUser = JSON.parse(cachedUserRaw);
                    } catch {
                        cachedUser = null;
                    }
                }

                const headers = token ? { Authorization: `Bearer ${token}` } : {};

                const [meRes, ordersRes, reviewsRes, wishlistRes] = await Promise.all([
                    fetch(`${API_URL}/api/auth/me`, { credentials: "include", headers }),
                    fetch(`${API_URL}/api/orders/me`, { credentials: "include", headers }),
                    fetch(`${API_URL}/api/reviews/me`, { credentials: "include", headers }),
                    fetch(`${API_URL}/api/wishlist`, { credentials: "include", headers }),
                ]);

                const meJson = meRes.ok ? await meRes.json() : {};
                const ordersJson = ordersRes.ok ? await ordersRes.json() : {};
                const reviewsJson = reviewsRes.ok ? await reviewsRes.json() : {};
                const wishJson = wishlistRes.ok ? await wishlistRes.json() : {};

                const orders = Array.isArray(ordersJson.orders)
                    ? ordersJson.orders
                    : Array.isArray(ordersJson)
                        ? ordersJson
                        : [];
                const reviews = Array.isArray(reviewsJson.reviews)
                    ? reviewsJson.reviews
                    : Array.isArray(reviewsJson)
                        ? reviewsJson
                        : [];
                const wishList = Array.isArray(wishJson.items)
                    ? wishJson.items
                    : Array.isArray(wishJson.wishlist)
                        ? wishJson.wishlist
                        : Array.isArray(wishJson)
                            ? wishJson
                            : [];

                const spent = orders.reduce(
                    (sum, o) =>
                        o.paymentStatus === "paid"
                            ? sum + Number(o.amount ?? o.totalPrice ?? o.total ?? 0)
                            : sum,
                    0
                );

                const resolvedUser = meJson.user || (meJson?.email ? meJson : cachedUser);

                if (active) {
                    setData({
                        user: resolvedUser,
                        totalOrders: orders.length,
                        totalSpent: spent,
                        wishlistCount: Number(wishJson?.count ?? wishList.length ?? resolvedUser?.wishlistCount ?? 0),
                        recentOrders: orders.slice(0, 5),
                        recentReviews: reviews.slice(0, 4),
                    });
                }
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, []);

    return (
        <DashboardShell
            role="user"
            title="Buyer Dashboard"
            subtitle="Track your orders, spending, wishlist, and submitted reviews."
            user={data.user}
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Total Orders
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : data.totalOrders}
                    </p>
                </div>
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Total Amount Spent
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : `৳${data.totalSpent.toLocaleString()}`}
                    </p>
                </div>
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Wishlist Count
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {loading ? "..." : data.wishlistCount}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">
                            Recent Orders
                        </h2>
                        <Link
                            href="/dashboard/user/orders"
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            View all
                        </Link>
                    </div>
                    <div className="mt-4 space-y-3">
                        {data.recentOrders.length === 0 ? (
                            <p className="text-sm text-slate-500">No orders placed yet.</p>
                        ) : (
                            data.recentOrders.map((order) => {
                                const id = order._id || order.id;
                                return (
                                    <Link
                                        key={id}
                                        href={`/dashboard/user/orders/${id}`}
                                        className="flex items-center justify-between rounded-2xl border border-slate-100 p-3.5 transition hover:bg-slate-50"
                                    >
                                        <div>
                                            <p className="text-sm font-medium text-slate-900">
                                                {order.listingTitle || order.title || `Order #${String(id).slice(-6)}`}
                                            </p>
                                            <p className="text-xs capitalize text-slate-500">
                                                {order.status || "pending"} • {order.paymentStatus || "unpaid"}
                                            </p>
                                        </div>
                                        <span className="text-sm font-bold tabular-nums text-slate-900">
                                            ৳{Number(order.amount ?? order.totalPrice ?? order.total ?? 0).toLocaleString()}
                                        </span>
                                    </Link>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">
                            Recent Reviews
                        </h2>
                        <Link
                            href="/dashboard/user/reviews"
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            View all
                        </Link>
                    </div>
                    <div className="mt-4 space-y-3">
                        {data.recentReviews.length === 0 ? (
                            <p className="text-sm text-slate-500">No reviews submitted yet.</p>
                        ) : (
                            data.recentReviews.map((rev, i) => (
                                <div
                                    key={rev._id || rev.id || i}
                                    className="rounded-2xl border border-slate-100 p-3.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-slate-900">
                                            {rev.listingTitle || "Verified Purchase"}
                                        </span>
                                        <span className="text-xs font-semibold text-amber-600">
                                            {rev.rating || 5} / 5
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-500">{rev.comment}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <AccountPanel mode="user" initialUser={data.user} />
        </DashboardShell>
    );
}