"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthToken() {
    if (typeof window === "undefined") return "";
    return (
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        ""
    );
}

function CheckoutStatusContent() {
    const params = useSearchParams();
    const stateParam = params.get("status"); // "success" | "cancel"
    const sessionId = params.get("session_id");

    const [state, setState] = useState({
        loading: stateParam === "success" && Boolean(sessionId),
        verified: false,
        orderId: null,
        message:
            stateParam === "cancel"
                ? "Stripe checkout was cancelled. No charge was confirmed."
                : "Checking payment verification...",
    });

    useEffect(() => {
        if (stateParam !== "success" || !sessionId) return;

        let active = true;
        (async () => {
            try {
                const token = getAuthToken();
                const res = await fetch(
                    `${API_URL}/api/payments/stripe/verify?session_id=${encodeURIComponent(sessionId)}`,
                    {
                        credentials: "include",
                        cache: "no-store",
                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                    }
                );
                const data = await res.json().catch(() => ({}));
                if (!active) return;

                if (!res.ok) {
                    setState({
                        loading: false,
                        verified: false,
                        orderId: data.orderId || null,
                        message: data.message || "Payment is still pending webhook confirmation.",
                    });
                    return;
                }

                setState({
                    loading: false,
                    verified: Boolean(data.paid),
                    orderId: data.orderId || null,
                    message: data.paid
                        ? "Stripe payment verified and order confirmed."
                        : "Payment session received; awaiting final confirmation.",
                });
            } catch {
                if (active) {
                    setState({
                        loading: false,
                        verified: false,
                        orderId: null,
                        message: "Could not verify session right now. Check My Orders in a moment.",
                    });
                }
            }
        })();

        return () => {
            active = false;
        };
    }, [stateParam, sessionId]);

    return (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${state.verified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                >
                    {state.loading ? "Verifying" : state.verified ? "Paid" : "Status"}
                </span>
                <h1 className="mt-4 text-2xl font-bold text-slate-900">
                    {state.loading
                        ? "Verifying Stripe Session..."
                        : state.verified
                            ? "Payment Confirmed"
                            : "Checkout Update"}
                </h1>
                <p className="mt-2 text-sm text-slate-600">{state.message}</p>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {state.orderId && (
                        <Link
                            href={`/dashboard/user/orders/${state.orderId}`}
                            className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                            View Order
                        </Link>
                    )}
                    <Link
                        href="/dashboard/user/orders"
                        className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                        My Orders
                    </Link>
                    <Link
                        href="/listings"
                        className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Browse Listings
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default function CheckoutStatusPage() {
    return (
        <Suspense fallback={<div className="mx-auto max-w-xl p-10 text-sm">Loading...</div>}>
            <CheckoutStatusContent />
        </Suspense>
    );
}