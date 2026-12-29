"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const IMGBB_API_KEY = process.env.NEXT_PUBLIC_IMGBB_API_KEY || "";

const CATEGORIES = [
    "electronics",
    "mobiles",
    "laptops",
    "furniture",
    "vehicles",
    "fashion",
    "books",
    "other",
];

const CONDITIONS = ["like-new", "good", "fair", "used"];

function getAuthToken() {
    if (typeof window === "undefined") return "";
    return (
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        ""
    );
}

export default function CreateListingPage() {
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        title: "",
        category: "electronics",
        condition: "good",
        price: "",
        location: "",
        imageUrl: "",
        description: "",
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setError("");
        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image file.");
            return;
        }

        if (!IMGBB_API_KEY) {
            setError(
                "ImgBB API key missing (NEXT_PUBLIC_IMGBB_API_KEY). For now, paste a direct https:// image URL."
            );
            return;
        }

        try {
            setUploading(true);
            const body = new FormData();
            body.append("image", file);

            const res = await fetch(
                `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
                {
                    method: "POST",
                    body,
                }
            );

            const data = await res.json();
            const uploadedUrl = data?.data?.display_url || data?.data?.url || "";
            if (!res.ok || !uploadedUrl) {
                throw new Error(data?.error?.message || "Image upload failed.");
            }

            setForm((prev) => ({ ...prev, imageUrl: uploadedUrl }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Image upload failed.");
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (uploading) {
            setError("Please wait until the image finishes uploading.");
            return;
        }

        const numericPrice = Number(form.price);
        if (!form.title.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
            setError("Please provide a valid title and price.");
            return;
        }

        const cleanImage = form.imageUrl.trim();
        const token = getAuthToken();

        try {
            setSubmitting(true);
            const res = await fetch(`${API_URL}/api/listings`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                credentials: "include",
                body: JSON.stringify({
                    title: form.title.trim(),
                    category: form.category,
                    condition: form.condition,
                    price: numericPrice,
                    location: form.location.trim(),
                    image: cleanImage,
                    images: cleanImage ? [cleanImage] : [],
                    description: form.description.trim(),
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Failed to publish listing.");
            }

            router.push("/dashboard/seller");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50/80 px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            Seller Listing Form
                        </span>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight">
                            Post a Pre-Owned Item
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Clear photos, accurate condition, and fair pricing sell faster on Bechedaw.
                        </p>
                    </div>
                    <Link
                        href="/dashboard/seller"
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Back
                    </Link>
                </div>

                {error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                        {error}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
                >
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Listing Title
                        </label>
                        <input
                            type="text"
                            name="title"
                            required
                            value={form.title}
                            onChange={handleChange}
                            placeholder="e.g. iPhone 13 128GB Battery Health 89%"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Category
                            </label>
                            <select
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm capitalize outline-none transition focus:border-slate-400 focus:bg-white"
                            >
                                {CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Condition
                            </label>
                            <select
                                name="condition"
                                value={form.condition}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm capitalize outline-none transition focus:border-slate-400 focus:bg-white"
                            >
                                {CONDITIONS.map((cond) => (
                                    <option key={cond} value={cond}>
                                        {cond}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Price (BDT)
                            </label>
                            <input
                                type="number"
                                name="price"
                                required
                                min="1"
                                value={form.price}
                                onChange={handleChange}
                                placeholder="18500"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Location
                            </label>
                            <input
                                type="text"
                                name="location"
                                required
                                value={form.location}
                                onChange={handleChange}
                                placeholder="e.g. Banani, Dhaka"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Image URL
                            </label>
                            <input
                                type="url"
                                name="imageUrl"
                                value={form.imageUrl}
                                onChange={handleChange}
                                placeholder="https://i.ibb.co/..."
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Upload From Laptop
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            disabled={uploading}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
                        />
                        {uploading && (
                            <p className="mt-1.5 text-xs font-medium text-emerald-700">
                                Uploading image...
                            </p>
                        )}
                        {form.imageUrl && (
                            <img
                                src={form.imageUrl}
                                alt="Preview"
                                className="mt-3 h-36 w-52 rounded-xl border border-slate-200 object-cover"
                            />
                        )}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Description
                        </label>
                        <textarea
                            name="description"
                            rows={4}
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Include accessories, warranty details, or any minor defects..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                        <Link
                            href="/dashboard/seller"
                            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={submitting || uploading}
                            className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
                        >
                            {submitting ? "Publishing..." : "Publish Listing"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}