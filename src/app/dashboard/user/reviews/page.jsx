"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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

export default function UserReviewsPage() {
    const [reviews, setReviews] = useState([]);
    const [eligibleOrders, setEligibleOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadReviews = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const headers = {
                ...getAuthHeaders(),
                "Cache-Control": "no-cache",
            };

            const [revRes, ordRes] = await Promise.all([
                fetch(`${API_URL}/api/reviews/me`, { credentials: "include", cache: "no-store", headers }),
                fetch(`${API_URL}/api/orders/me`, { credentials: "include", cache: "no-store", headers }),
            ]);

            if (!revRes.ok) {
                const errData = await revRes.json().catch(() => ({}));
                throw new Error(errData?.message || "Failed to load reviews.");
            }

            const revJson = await revRes.json().catch(() => ({}));
            const revList = Array.isArray(revJson?.reviews)
                ? revJson.reviews
                : Array.isArray(revJson)
                    ? revJson
                    : [];
            setReviews(revList);

            if (ordRes.ok) {
                const ordJson = await ordRes.json().catch(() => ({}));
                const ordList = Array.isArray(ordJson?.orders)
                    ? ordJson.orders
                    : Array.isArray(ordJson)
                        ? ordJson
                        : [];

                const reviewedOrderIds = new Set(
                    revList.map((r) => String(r?.orderId || "")).filter(Boolean)
                );

                const eligible = ordList.filter((o) => {
                    const id = String(o?._id || o?.id || "");
                    const isDelivered = String(o?.status || "").toLowerCase() === "delivered";
                    return isDelivered && !o?.hasReview && !reviewedOrderIds.has(id);
                });
                setEligibleOrders(eligible);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load reviews.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadReviews();
    }, [loadReviews]);

    return (
        <DashboardShell
            role="user"
            title="My Reviews"
            subtitle="Submitted reviews for delivered orders and orders awaiting your feedback."
        >
            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    {error}
                </div>
            )}

            {eligibleOrders.length > 0 && (
                <section className="rounded-3xl border border-emerald-200/80 bg-emerald-50/60 p-6">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Delivered Orders Ready for Review
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-3">
                        {eligibleOrders.map((order) => {
                            const id = order._id || order.id;
                            return (
                                <Link
                                    key={id}
                                    href={`/dashboard/user/orders/${id}#review`}
                                    className="rounded-2xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:border-emerald-400"
                                >
                                    {order.listingTitle || order.title || `Order #${String(id).slice(-6)}`} → Review
                                </Link>
                            );
                        })}
                    </div>
                </section>
            )}

            <section className="space-y-4">
                {loading ? (
                    <div className="h-48 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                ) : reviews.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                        No reviews submitted yet.
                    </div>
                ) : (
                    reviews.map((rev, idx) => (
                        <article
                            key={rev._id || rev.id || idx}
                            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900">
                                        {rev.listingTitle || "Verified Purchase"}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        Order #{String(rev.orderId || "").slice(-8)}
                                    </p>
                                </div>
                                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                                    {rev.rating || 5} / 5 ★
                                </span>
                            </div>
                            <p className="mt-3 text-sm text-slate-700">{rev.comment}</p>
                        </article>
                    ))
                )}
            </section>
        </DashboardShell>
    );
}