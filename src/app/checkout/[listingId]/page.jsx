"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import RoleGuard from "@/components/RoleGuard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function CheckoutContent() {
    const { listingId } = useParams();
    const router = useRouter();

    const [listing, setListing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [shipping, setShipping] = useState({
        fullName: "",
        phone: "",
        address: "",
        city: "Dhaka",
    });

    useEffect(() => {
        if (!listingId) return;
        let active = true;
        (async () => {
            try {
                setLoading(true);
                const res = await fetch(`${API_URL}/api/listings/${listingId}`, {
                    credentials: "include",
                });
                if (!res.ok) throw new Error("Listing not found.");
                const data = await res.json();
                if (active) setListing(data.listing || data);
            } catch (err) {
                if (active) {
                    setError(err instanceof Error ? err.message : "Failed to load listing.");
                }
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [listingId]);

    const handleStripeCheckout = async (e) => {
        e.preventDefault();
        setError("");

        if (!shipping.fullName.trim() || !shipping.phone.trim() || !shipping.address.trim()) {
            setError("Please fill in recipient name, phone number, and shipping address.");
            return;
        }

        try {
            setSubmitting(true);
            const res = await fetch(`${API_URL}/api/payments/stripe/checkout`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    listingId,
                    gateway: "stripe",
                    shippingDetails: {
                        fullName: shipping.fullName.trim(),
                        phone: shipping.phone.trim(),
                        address: shipping.address.trim(),
                        city: shipping.city.trim(),
                    },
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Could not start Stripe checkout.");
            }

            if (data.url) {
                window.location.href = data.url;
                return;
            }

            if (data.orderId) {
                router.push(`/dashboard/user/orders/${data.orderId}`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Stripe checkout failed.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RoleGuard allowedRoles={["user", "seller", "admin"]}>
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Checkout with Stripe
                        </h1>
                        <p className="text-sm text-slate-500">
                            Card payments run via Stripe Checkout. Order status updates only after server-side webhook/session verification.
                        </p>
                    </div>
                    <Link
                        href={`/listings/${listingId}`}
                        className="text-sm font-semibold text-slate-700 hover:underline"
                    >
                        Back to listing
                    </Link>
                </div>

                {error && (
                    <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                ) : !listing ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                        Listing unavailable.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <form
                            onSubmit={handleStripeCheckout}
                            className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7"
                        >
                            <h2 className="text-base font-semibold text-slate-900">
                                Shipping Details
                            </h2>

                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={shipping.fullName}
                                    onChange={(e) =>
                                        setShipping((prev) => ({ ...prev, fullName: e.target.value }))
                                    }
                                    placeholder="Recipient name"
                                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        value={shipping.phone}
                                        onChange={(e) =>
                                            setShipping((prev) => ({ ...prev, phone: e.target.value }))
                                        }
                                        placeholder="01XXXXXXXXX"
                                        className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        City
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={shipping.city}
                                        onChange={(e) =>
                                            setShipping((prev) => ({ ...prev, city: e.target.value }))
                                        }
                                        className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Street Address
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={shipping.address}
                                    onChange={(e) =>
                                        setShipping((prev) => ({ ...prev, address: e.target.value }))
                                    }
                                    placeholder="House, road, area, landmarks"
                                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                                />
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-800">
                                Payment Method: Stripe Checkout (Card)
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                {submitting ? "Redirecting to Stripe..." : "Pay with Stripe"}
                            </button>
                        </form>

                        <aside className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5">
                            <h2 className="text-base font-semibold text-slate-900">
                                Order Summary
                            </h2>
                            <div className="overflow-hidden rounded-2xl bg-slate-100">
                                <img
                                    src={
                                        listing.images?.[0] ||
                                        "https://placehold.co/600x400/f1f5f9/64748b?text=Bechedaw"
                                    }
                                    alt={listing.title}
                                    className="h-44 w-full object-cover"
                                />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-slate-900">
                                    {listing.title}
                                </h3>
                                <p className="mt-1 text-xs capitalize text-slate-500">
                                    {listing.category} • {listing.location || "Bangladesh"}
                                </p>
                            </div>
                            <div className="border-t border-slate-100 pt-4">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-slate-500">Total</span>
                                    <span className="text-lg font-bold tabular-nums text-slate-900">
                                        ৳{Number(listing.price || 0).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </aside>
                    </div>
                )}
            </div>
        </RoleGuard>
    );
}

export default function CheckoutPage() {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                </div>
            }
        >
            <CheckoutContent />
        </Suspense>
    );
}