"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token = localStorage.getItem("bechedaw_token") || "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function OrderDetailsContent() {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [paying, setPaying] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [review, setReview] = useState({ rating: 5, comment: "" });

    const loadOrder = async () => {
        if (!id) return;
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/api/orders/${id}`, {
                credentials: "include",
                headers: getAuthHeaders(),
            });
            if (!res.ok) throw new Error("Order not found or not accessible.");
            const data = await res.json();
            setOrder(data.order || data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load order.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrder();
    }, [id]);

    const handleStripeCheckout = async () => {
        try {
            setPaying(true);
            setError("");
            setNotice("");

            const res = await fetch(`${API_URL}/api/payments/stripe/checkout`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify({
                    orderId: id,
                    listingId: order?.listingId,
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
            setPaying(false);
        }
    };

    const handleDeliver = async () => {
        try {
            setBusy(true);
            setError("");
            setNotice("");
            const res = await fetch(`${API_URL}/api/orders/${id}/deliver`, {
                method: "PATCH",
                credentials: "include",
                headers: getAuthHeaders(),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to mark delivered.");
            setNotice("Order marked as delivered. Review form is now unlocked.");
            await loadOrder();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed.");
        } finally {
            setBusy(false);
        }
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        try {
            setBusy(true);
            setError("");
            setNotice("");
            const res = await fetch(`${API_URL}/api/reviews`, {
                method: "POST",
                headers: { "Content-Type": "application/json", ...getAuthHeaders() },
                credentials: "include",
                body: JSON.stringify({
                    orderId: id,
                    listingId: order?.listingId,
                    rating: Number(review.rating),
                    comment: review.comment.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Could not submit review.");
            setNotice("Review submitted successfully.");
            await loadOrder();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Review failed.");
        } finally {
            setBusy(false);
        }
    };

    const displayAmount = Number(
        order?.amount ?? order?.totalPrice ?? order?.total ?? 0
    );
    const isPaid = order?.paymentStatus === "paid";

    return (
        <DashboardShell
            role="user"
            title={`Order #${String(id || "").slice(-8)}`}
            subtitle="Timeline, receipt download, delivery confirmation, and verified review."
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

            {loading ? (
                <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
            ) : !order ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                    Order details unavailable.
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    {order.listingTitle || order.title || "Marketplace Item"}
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Seller: {order.sellerName || "Verified Seller"} • Transaction:{" "}
                                    <span className="font-mono">{order.transactionId || "Pending"}</span>
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xl font-bold tabular-nums text-slate-900">
                                    ৳{displayAmount.toLocaleString()}
                                </p>
                                <p className="text-xs capitalize text-slate-500">
                                    {order.paymentStatus || "unpaid"} • {order.status || "pending"}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-3">
                            {!isPaid && order.status !== "cancelled" && (
                                <button
                                    type="button"
                                    disabled={paying || displayAmount <= 0}
                                    onClick={handleStripeCheckout}
                                    className="rounded-2xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {paying ? "Redirecting to Stripe..." : "Pay with Stripe"}
                                </button>
                            )}
                            {isPaid && (
                                <a
                                    href={`${API_URL}/api/orders/${id}/receipt`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded-2xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Download Receipt
                                </a>
                            )}
                            {order.status === "shipped" && isPaid && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={handleDeliver}
                                    className="rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    Mark as Delivered
                                </button>
                            )}
                            <Link
                                href="/dashboard/user/orders"
                                className="rounded-2xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                                All Orders
                            </Link>
                        </div>
                    </div>

                    {order.status === "delivered" && !order.hasReview && (
                        <form
                            id="review"
                            onSubmit={handleReviewSubmit}
                            className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
                        >
                            <h3 className="text-base font-semibold text-slate-900">
                                Leave a Review
                            </h3>
                            <div className="max-w-xs">
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Rating (1–5)
                                </label>
                                <select
                                    value={review.rating}
                                    onChange={(e) =>
                                        setReview((prev) => ({ ...prev, rating: e.target.value }))
                                    }
                                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                                >
                                    {[5, 4, 3, 2, 1].map((n) => (
                                        <option key={n} value={n}>
                                            {n} Stars
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Comment
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={review.comment}
                                    onChange={(e) =>
                                        setReview((prev) => ({ ...prev, comment: e.target.value }))
                                    }
                                    placeholder="Share item condition, packaging, and seller experience..."
                                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={busy}
                                className="rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                            >
                                Submit Review
                            </button>
                        </form>
                    )}
                </div>
            )}
        </DashboardShell>
    );
}

export default function OrderDetailsPage() {
    return (
        <Suspense
            fallback={
                <DashboardShell
                    role="user"
                    title="Order Details"
                    subtitle="Loading order details..."
                >
                    <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                </DashboardShell>
            }
        >
            <OrderDetailsContent />
        </Suspense>
    );
}