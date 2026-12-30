"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const CATEGORIES = [
    "electronics",
    "mobiles",
    "laptops",
    "furniture",
    "vehicles",
    "fashion",
    "books",
    "home appliances",
];

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function EditListingContent() {
    const { id } = useParams();
    const router = useRouter();

    const [form, setForm] = useState({
        title: "",
        description: "",
        category: "electronics",
        condition: "good",
        price: "",
        location: "",
        imagesText: "",
        status: "pending",
        hasConfirmedOrders: false,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        if (!id) return;
        let active = true;
        (async () => {
            try {
                setLoading(true);
                const res = await fetch(`${API_URL}/api/listings/${id}`, {
                    credentials: "include",
                    headers: getAuthHeaders(),
                });
                if (!res.ok) throw new Error("Could not load listing.");
                const data = await res.json();
                const item = data.listing || data;
                if (!active) return;

                const imagesList = Array.isArray(item.images) && item.images.length > 0
                    ? item.images
                    : item.image
                        ? [item.image]
                        : [];

                setForm({
                    title: item.title || "",
                    description: item.description || "",
                    category: item.category || "electronics",
                    condition: item.condition || "good",
                    price: item.price ?? "",
                    location: item.location || "",
                    imagesText: imagesList.join(", "),
                    status: item.status || "pending",
                    hasConfirmedOrders: Boolean(
                        item.hasConfirmedOrders || ["sold", "reserved"].includes(String(item.status || "").toLowerCase())
                    ),
                });
            } catch (err) {
                if (active) {
                    setError(err instanceof Error ? err.message : "Load failed.");
                }
            } finally {
                if (active) setLoading(false);
            }
        })();
        return () => {
            active = false;
        };
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setNotice("");

        const images = form.imagesText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

        try {
            setSaving(true);
            const res = await fetch(`${API_URL}/api/listings/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                credentials: "include",
                body: JSON.stringify({
                    title: form.title.trim(),
                    description: form.description.trim(),
                    category: form.category,
                    condition: form.condition,
                    price: Number(form.price),
                    location: form.location.trim(),
                    images,
                    image: images[0] || "",
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Could not update listing.");
            setNotice("Listing updated.");
            setTimeout(() => router.push("/dashboard/seller/listings"), 900);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="Edit Listing"
            subtitle="Update listing details and images. Confirmed orders are protected from silent price shifts."
        >
            {form.hasConfirmedOrders && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    This listing has confirmed or completed orders ({form.status}). Price and stock edits may be restricted by the server to keep buyer records consistent.
                </div>
            )}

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
                <div className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-white" />
            ) : (
                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
                >
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Title
                        </label>
                        <input
                            type="text"
                            required
                            value={form.title}
                            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Description
                        </label>
                        <textarea
                            rows={4}
                            required
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Category
                            </label>
                            <select
                                value={form.category}
                                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm capitalize"
                            >
                                {CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Condition
                            </label>
                            <select
                                value={form.condition}
                                onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                            >
                                <option value="new">New</option>
                                <option value="like_new">Like New</option>
                                <option value="good">Good</option>
                                <option value="fair">Fair</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Price (BDT)
                            </label>
                            <input
                                type="number"
                                required
                                min="0"
                                value={form.price}
                                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Location
                            </label>
                            <input
                                type="text"
                                value={form.location}
                                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                                placeholder="e.g. Dhaka"
                                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Image URLs (comma separated)
                        </label>
                        <input
                            type="text"
                            value={form.imagesText}
                            onChange={(e) => setForm((p) => ({ ...p, imagesText: e.target.value }))}
                            placeholder="https://..., https://..."
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-2xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                        <Link
                            href="/dashboard/seller/listings"
                            className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </Link>
                    </div>
                </form>
            )}
        </DashboardShell>
    );
}

export default function EditListingPage() {
    return (
        <Suspense
            fallback={
                <DashboardShell
                    role="seller"
                    requireApprovedSeller
                    title="Edit Listing"
                    subtitle="Loading listing details..."
                >
                    <div className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                </DashboardShell>
            }
        >
            <EditListingContent />
        </Suspense>
    );
}