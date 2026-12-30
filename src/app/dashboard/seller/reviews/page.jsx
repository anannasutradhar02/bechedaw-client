"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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

function renderStars(rating) {
    const value = Math.round(Number(rating || 0));
    return (
        "★".repeat(Math.max(0, Math.min(5, value))) +
        "☆".repeat(Math.max(0, 5 - value))
    );
}

export default function SellerReviewsPage() {
    const [reviews, setReviews] = useState([]);
    const [stats, setStats] = useState({ totalReviews: 0, averageRating: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadReviews = async () => {
        try {
            setLoading(true);
            setError("");

            const res = await fetch(`${API_URL}/api/reviews/seller`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load reviews (${res.status})`);
            }

            const list = Array.isArray(data?.reviews) ? data.reviews : [];
            setReviews(list);
            setStats({
                totalReviews: Number(data?.stats?.totalReviews ?? list.length),
                averageRating: Number(data?.stats?.averageRating ?? 0),
            });
        } catch (err) {
            setReviews([]);
            setError(err instanceof Error ? err.message : "Could not load reviews.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReviews();
    }, []);

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="Customer Reviews"
            subtitle="See verified ratings and feedback buyers left on your sold items."
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/60 p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                        Average Rating
                    </p>
                    <p className="mt-2 flex items-baseline gap-2 text-2xl font-bold tabular-nums text-slate-900">
                        <span>
                            {stats.totalReviews > 0 ? stats.averageRating.toFixed(1) : "—"}
                        </span>
                        <span className="text-sm font-medium text-amber-500">
                            {stats.totalReviews > 0
                                ? renderStars(stats.averageRating)
                                : "No ratings yet"}
                        </span>
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Total Reviews
                    </p>
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                        {loading ? "—" : stats.totalReviews}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        From verified delivered orders
                    </p>
                </div>
            </div>

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadReviews}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="space-y-4">
                {loading ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                        Loading customer reviews...
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        No customer reviews yet. Reviews appear here after buyers receive their orders and leave feedback.
                    </div>
                ) : (
                    reviews.map((review) => {
                        const id = review._id || review.id;
                        return (
                            <div
                                key={id}
                                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-base font-semibold text-slate-900">
                                            {review.listingTitle || "Marketplace Item"}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            By{" "}
                                            <span className="font-medium text-slate-700">
                                                {review.userName || review.buyerEmail || "Verified Buyer"}
                                            </span>
                                            {review.createdAt
                                                ? ` • ${new Date(review.createdAt).toLocaleDateString()}`
                                                : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                                            {review.rating} / 5 ★
                                        </span>
                                        {review.orderId && (
                                            <Link
                                                href={`/dashboard/user/orders/${review.orderId}`}
                                                className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                            >
                                                Order
                                            </Link>
                                        )}
                                    </div>
                                </div>
                                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                                    {review.comment}
                                </p>
                            </div>
                        );
                    })
                )}
            </div>
        </DashboardShell>
    );
}