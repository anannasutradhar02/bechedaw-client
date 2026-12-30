"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function BecomeSellerPage() {
    const router = useRouter();
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({
        businessName: "",
        businessDescription: "",
        phone: "",
        address: "",
        nidOrTradeId: "",
    });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const res = await fetch(`${API_URL}/api/auth/me`, {
                    credentials: "include",
                    cache: "no-store",
                    headers: getAuthHeaders(),
                });
                const data = await res.json().catch(() => ({}));
                const user = data?.user || (data?.email ? data : null);
                if (!active) return;

                if (user?.role === "admin" || user?.sellerStatus === "approved") {
                    router.replace("/dashboard/seller");
                    return;
                }

                setProfile(user);
                setForm({
                    businessName: user?.shopName || user?.businessName || "",
                    businessDescription: user?.businessDescription || "",
                    phone: user?.phone || "",
                    address: user?.address || "",
                    nidOrTradeId: user?.nidOrTradeId || "",
                });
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
        try {
            setSubmitting(true);
            setNotice("");
            setError("");

            const res = await fetch(`${API_URL}/api/auth/request-seller`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify(form),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to submit seller application.");
            }

            const updatedUser = data?.user || {
                ...(profile || {}),
                role: "seller",
                sellerStatus: "pending",
                shopName: form.businessName,
                businessDescription: form.businessDescription,
                phone: form.phone,
                address: form.address,
            };
            setProfile(updatedUser);
            if (typeof window !== "undefined") {
                localStorage.setItem("bechedaw_user", JSON.stringify(updatedUser));
            }
            setNotice("Seller application submitted. Status is now pending admin approval.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Submission failed.");
        } finally {
            setSubmitting(false);
        }
    };

    const status = String(profile?.sellerStatus || "none").toLowerCase();

    return (
        <DashboardShell
            role="user"
            title="Become a Seller"
            subtitle="Apply for a verified seller account to list items and manage sales."
            user={profile}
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
            ) : (
                <div className="space-y-6">
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-semibold text-slate-900">
                                    Application Status
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Approved sellers automatically unlock the Seller Dashboard.
                                </p>
                            </div>
                            <span
                                className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${status === "pending"
                                        ? "bg-amber-50 text-amber-700"
                                        : status === "rejected"
                                            ? "bg-rose-50 text-rose-700"
                                            : "bg-slate-100 text-slate-700"
                                    }`}
                            >
                                {status}
                            </span>
                        </div>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Business / Shop Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.businessName}
                                    onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
                                    placeholder="e.g. Dhaka Gadget Hub"
                                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Phone Number
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.phone}
                                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                                    placeholder="+8801XXXXXXXXX"
                                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Pickup / Business Address
                            </label>
                            <input
                                type="text"
                                required
                                value={form.address}
                                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                                placeholder="Area, road, city"
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Trade License / NID Reference (Optional)
                            </label>
                            <input
                                type="text"
                                value={form.nidOrTradeId}
                                onChange={(e) => setForm((p) => ({ ...p, nidOrTradeId: e.target.value }))}
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Business Description
                            </label>
                            <textarea
                                rows={3}
                                required
                                value={form.businessDescription}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, businessDescription: e.target.value }))
                                }
                                placeholder="What products do you plan to sell?"
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting || status === "pending"}
                            className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                            {status === "pending"
                                ? "Application Under Review"
                                : submitting
                                    ? "Submitting..."
                                    : status === "rejected"
                                        ? "Reapply as Seller"
                                        : "Submit Seller Application"}
                        </button>
                    </form>
                </div>
            )}
        </DashboardShell>
    );
}