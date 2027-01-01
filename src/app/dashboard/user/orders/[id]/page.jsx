"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TIMELINE_STEPS = [
    { key: "pending", label: "Pending", description: "Order placed" },
    { key: "confirmed", label: "Confirmed", description: "Payment verified" },
    { key: "shipped", label: "Shipped", description: "On the way" },
    { key: "delivered", label: "Delivered", description: "Order received" },
];

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function getStoredRole() {
    if (typeof window === "undefined") return "user";
    try {
        const raw =
            localStorage.getItem("bechedaw_user") ||
            localStorage.getItem("user") ||
            "";
        if (raw) {
            const parsed = JSON.parse(raw);
            const r = String(parsed?.role || "").toLowerCase();
            if (r === "seller" || r === "admin") return r;
        }
    } catch {
        // ignore parse errors
    }
    return "user";
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function downloadOrderReceipt(order, id) {
    if (typeof window === "undefined") return;

    const amount = Number(order?.amount ?? order?.totalPrice ?? order?.total ?? 0);
    const formattedDate = order?.paidAt || order?.createdAt
        ? new Date(order.paidAt || order.createdAt).toLocaleString()
        : new Date().toLocaleString();

    const receiptWindow = window.open("", "_blank", "width=760,height=840");
    if (!receiptWindow) return;

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Bechedaw Receipt - #${escapeHtml(String(id || "").slice(-8))}</title>
  <style>
- { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px;
      font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }
    .sheet {
      max-width: 640px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      padding: 32px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06);
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 20px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      font-weight: 800;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: #059669;
      color: #fff;
      font-size: 16px;
    }
    .muted { color: #64748b; font-size: 12px; margin-top: 4px; }
    .pill {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .amount-box {
      margin: 24px 0;
      padding: 20px;
      border-radius: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .amount { font-size: 28px; font-weight: 800; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    td { padding: 12px 4px; border-bottom: 1px solid #f1f5f9; }
    td.label { color: #64748b; width: 40%; }
    td.val { font-weight: 600; text-align: right; word-break: break-all; }
    .footer {
      margin-top: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: #64748b;
    }
    .actions { margin-top: 24px; display: flex; gap: 10px; }
    button {
      cursor: pointer;
      border: 0;
      border-radius: 12px;
      padding: 10px 18px;
      font-size: 13px;
      font-weight: 700;
      background: #0f172a;
      color: #fff;
    }
    button.secondary { background: #e2e8f0; color: #0f172a; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { box-shadow: none; border: 0; }
      .actions { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="brand"><span class="badge">B</span> Bechedaw.com</div>
        <div class="muted">Official Payment Receipt • support@bechedaw.com</div>
      </div>
      <span class="pill">${escapeHtml(order?.paymentStatus || "paid")}</span>
    </div>

    <div class="amount-box">
      <div>
        <div class="muted" style="margin:0;">Total Amount Paid</div>
        <div style="font-size:15px;font-weight:700;margin-top:4px;">${escapeHtml(order?.listingTitle || order?.title || "Marketplace Item")}</div>
      </div>
      <div class="amount">৳${amount.toLocaleString()}</div>
    </div>

    <table>
      <tr><td class="label">Order ID</td><td class="val">${escapeHtml(id)}</td></tr>
      <tr><td class="label">Seller</td><td class="val">${escapeHtml(order?.sellerName || order?.sellerEmail || "Verified Seller")}</td></tr>
      <tr><td class="label">Order Status</td><td class="val" style="text-transform:capitalize;">${escapeHtml(order?.status || "confirmed")}</td></tr>
      <tr><td class="label">Payment Status</td><td class="val" style="text-transform:capitalize;">${escapeHtml(order?.paymentStatus || "paid")}</td></tr>
      <tr><td class="label">Transaction ID</td><td class="val">${escapeHtml(order?.transactionId || "N/A")}</td></tr>
      <tr><td class="label">Date</td><td class="val">${escapeHtml(formattedDate)}</td></tr>
    </table>

    <div class="footer">
      <span>Banani, Dhaka, Bangladesh</span>
      <span>Verified Recommerce Marketplace</span>
    </div>

    <div class="actions">
      <button onclick="window.print()">Print / Save as PDF</button>
      <button class="secondary" onclick="window.close()">Close</button>
    </div>
  </div>
</body>
</html>`;

    receiptWindow.document.open();
    receiptWindow.document.write(html);
    receiptWindow.document.close();
}

function CheckIcon({ className = "h-4 w-4" }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <path d="M20 6 9 17l-5-5" />
        </svg>
    );
}

function OrderDetailsContent() {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [existingReview, setExistingReview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [paying, setPaying] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [review, setReview] = useState({ rating: 5, comment: "" });
    const [viewerRole, setViewerRole] = useState("user");

    useEffect(() => {
        setViewerRole(getStoredRole());
    }, []);

    const loadOrder = async () => {
        if (!id) return;
        try {
            setLoading(true);
            const headers = getAuthHeaders();

            const [orderRes, reviewRes] = await Promise.all([
                fetch(`${API_URL}/api/orders/${id}`, { credentials: "include", headers }),
                fetch(`${API_URL}/api/reviews/order/${id}`, { credentials: "include", headers }),
            ]);

            if (!orderRes.ok) throw new Error("Order not found or not accessible.");
            const data = await orderRes.json();
            setOrder(data.order || data);

            if (reviewRes.ok) {
                const revData = await reviewRes.json().catch(() => ({}));
                setExistingReview(revData?.review || null);
            }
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
        if (existingReview) return;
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
            setExistingReview(data?.review || { rating: review.rating, comment: review.comment });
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
    const status = String(order?.status || "pending").toLowerCase();
    const isCancelled = status === "cancelled";
    const isDelivered = status === "delivered";
    const currentStepIdx = Math.max(
        0,
        TIMELINE_STEPS.findIndex((step) => step.key === status)
    );
    const canDeliver = ["confirmed", "shipped"].includes(status) && isPaid;
    const hasReviewed = Boolean(existingReview || order?.hasReview);

    return (
        <DashboardShell
            role={viewerRole}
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
                                    Seller: {order.sellerName || order.sellerEmail || "Verified Seller"} • Transaction:{" "}
                                    <span className="font-mono">{order.transactionId || "Pending"}</span>
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xl font-bold tabular-nums text-slate-900">
                                    ৳{displayAmount.toLocaleString()}
                                </p>
                                <div className="mt-1 flex items-center justify-end gap-1.5">
                                    <span
                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${isPaid
                                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                            : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                                            }`}
                                    >
                                        {order.paymentStatus || "unpaid"}
                                    </span>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${isDelivered
                                            ? "bg-emerald-600 text-white"
                                            : isCancelled
                                                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                                                : "bg-slate-100 text-slate-700"
                                            }`}
                                    >
                                        {status}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5">
                            <div className="mb-4 flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Order Progress
                                </p>
                                <span
                                    className={`text-xs font-semibold ${isDelivered
                                        ? "text-emerald-700"
                                        : isCancelled
                                            ? "text-rose-600"
                                            : "text-slate-600"
                                        }`}
                                >
                                    {isDelivered
                                        ? "All steps completed"
                                        : isCancelled
                                            ? "Order cancelled"
                                            : `Step ${currentStepIdx + 1} of ${TIMELINE_STEPS.length}`}
                                </span>
                            </div>

                            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:gap-2">
                                {TIMELINE_STEPS.map((step, idx) => {
                                    const isCompleted =
                                        !isCancelled &&
                                        (isDelivered ? idx <= currentStepIdx : idx < currentStepIdx);
                                    const isCurrent =
                                        !isCancelled && !isDelivered && idx === currentStepIdx;
                                    const isLast = idx === TIMELINE_STEPS.length - 1;
                                    const connectorDone =
                                        !isCancelled && idx < currentStepIdx;

                                    return (
                                        <li
                                            key={step.key}
                                            className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:text-center"
                                        >
                                            {!isLast && (
                                                <span
                                                    aria-hidden="true"
                                                    className={`hidden sm:block absolute top-4 left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] h-0.5 rounded-full transition-colors ${connectorDone
                                                        ? "bg-emerald-500"
                                                        : "bg-slate-200"
                                                        }`}
                                                />
                                            )}

                                            {!isLast && (
                                                <span
                                                    aria-hidden="true"
                                                    className={`sm:hidden absolute left-4 top-8 -bottom-4 w-0.5 -translate-x-1/2 rounded-full ${connectorDone
                                                        ? "bg-emerald-500"
                                                        : "bg-slate-200"
                                                        }`}
                                                />
                                            )}

                                            <div
                                                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${isCompleted
                                                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                                                    : isCurrent
                                                        ? "bg-white text-emerald-700 ring-2 ring-emerald-500 ring-offset-2 ring-offset-slate-50 shadow-sm"
                                                        : "border border-slate-300 bg-white text-slate-400"
                                                    }`}
                                            >
                                                {isCompleted ? <CheckIcon /> : idx + 1}
                                            </div>

                                            <div className="min-w-0">
                                                <p
                                                    className={`text-xs font-semibold ${isCompleted
                                                        ? "text-emerald-800"
                                                        : isCurrent
                                                            ? "text-slate-900"
                                                            : "text-slate-400"
                                                        }`}
                                                >
                                                    {step.label}
                                                </p>
                                                <p
                                                    className={`mt-0.5 text-[11px] ${isCompleted
                                                        ? "font-medium text-emerald-600"
                                                        : isCurrent
                                                            ? "font-medium text-amber-600"
                                                            : "text-slate-400"
                                                        }`}
                                                >
                                                    {isCompleted
                                                        ? "Completed"
                                                        : isCurrent
                                                            ? "In Progress"
                                                            : step.description}
                                                </p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-3">
                            {!isPaid && !isCancelled && (
                                <button
                                    type="button"
                                    disabled={paying || displayAmount <= 0}
                                    onClick={handleStripeCheckout}
                                    className="rounded-2xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {paying ? "Redirecting to Stripe..." : "Pay Now"}
                                </button>
                            )}
                            {isPaid && (
                                <button
                                    type="button"
                                    onClick={() => downloadOrderReceipt(order, id)}
                                    className="rounded-2xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Download Receipt
                                </button>
                            )}
                            {canDeliver && (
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
                                href={
                                    viewerRole === "seller"
                                        ? "/dashboard/seller/sales"
                                        : "/dashboard/user/orders"
                                }
                                className="rounded-2xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                                All Orders
                            </Link>
                        </div>
                    </div>

                    {status === "delivered" && hasReviewed && (
                        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                            <h3 className="text-base font-semibold text-slate-900">
                                Review Submitted
                            </h3>
                            <p className="mt-1 text-sm font-medium text-amber-700">
                                Rating: {existingReview?.rating || 5} / 5 ★
                            </p>
                            {existingReview?.comment && (
                                <p className="mt-2 text-sm text-slate-600">
                                    {existingReview.comment}
                                </p>
                            )}
                        </div>
                    )}

                    {status === "delivered" && !hasReviewed && (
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