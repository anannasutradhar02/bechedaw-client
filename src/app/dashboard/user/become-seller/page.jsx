"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const BADGE = {
    pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    approved: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
};

export default function BecomeSellerPage() {
    const router = useRouter();
    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        businessName: "",
        description: "",
        documentUrl: "",
    });

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const res = await fetch(`${API_URL}/api/seller-applications/me`, {
                    credentials: "include",
                });
                if (!res.ok) return;
                const data = await res.json();
                const app = data.application || data;
                if (!active || !app?.status) return;
                setApplication(app);
                if (app.status === "approved") {
                    router.replace("/dashboard/seller");
                }
            } finally {
                if (active) setLoading(false);
            }
        })();
        return () => {
            active = false;
        };
    }, [router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        try {
            setSubmitting(true);
            const res = await fetch(`${API_URL}/api/seller-applications`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(form),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Could not submit seller application.");
            }

            const saved = data.application || { ...form, status: "pending" };
            setApplication(saved);
            setMessage("Application submitted. Status is now pending admin review.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Submission failed.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-[80vh] bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
                    <span className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                        Seller Upgrade
                    </span>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                        Become a Verified Seller
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Submit your business details and NID/document proof. Once approved, your account upgrades to seller automatically.
                    </p>

                    {!loading && application?.status && (
                        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-slate-800">
                                    Current Application Status
                                </span>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${BADGE[application.status] || "bg-slate-200 text-slate-700"
                                        }`}
                                >
                                    {application.status}
                                </span>
                            </div>
                            {application.rejectionReason && (
                                <p className="mt-2 text-xs text-rose-700">
                                    Reason: {application.rejectionReason}
                                </p>
                            )}
                        </div>
                    )}

                    {error && (
                        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                            {error}
                        </div>
                    )}
                    {message && (
                        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                            {message}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Business / Shop Name
                            </label>
                            <input
                                type="text"
                                required
                                value={form.businessName}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, businessName: e.target.value }))
                                }
                                placeholder="e.g. Dhaka Gear Hub"
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Business Description
                            </label>
                            <textarea
                                rows={4}
                                required
                                value={form.description}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, description: e.target.value }))
                                }
                                placeholder="What categories do you sell and how do you inspect items?"
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                NID / Document URL
                            </label>
                            <input
                                type="url"
                                required
                                value={form.documentUrl}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, documentUrl: e.target.value }))
                                }
                                placeholder="https://..."
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:bg-white"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting || application?.status === "pending"}
                            className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                            {application?.status === "pending"
                                ? "Application Pending Review"
                                : submitting
                                    ? "Submitting..."
                                    : "Submit Seller Application"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}