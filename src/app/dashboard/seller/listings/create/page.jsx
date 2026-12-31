"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { uploadImageToImgBB } from "@/lib/imagebb";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function normalizeApiBase(url) {
    const trimmed = String(url || "http://localhost:8000")
        .trim()
        .replace(/\/+$/, "");
    return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

const API_BASE = normalizeApiBase(RAW_API_URL);

const DEFAULT_CATEGORIES = [
    { value: "electronics", label: "Electronics" },
    { value: "mobiles", label: "Mobiles" },
    { value: "laptops", label: "Laptops" },
    { value: "furniture", label: "Furniture" },
    { value: "vehicles", label: "Vehicles" },
    { value: "fashion", label: "Fashion" },
    { value: "books", label: "Books" },
];

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token = localStorage.getItem("bechedaw_token") || "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function readCachedUser() {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem("bechedaw_user");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed?.user || parsed || null;
    } catch {
        return null;
    }
}

function normalizeCategoryOptions(data) {
    const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.categories)
            ? data.categories
            : Array.isArray(data?.data)
                ? data.data
                : [];

    const merged = [];
    const seen = new Set();

    for (const entry of rawList) {
        if (typeof entry === "object" && entry && entry.isActive === false) {
            continue;
        }
        const label =
            typeof entry === "string"
                ? entry.trim()
                : String(entry?.name || entry?.title || entry?.categoryName || "").trim();
        if (!label) continue;
        const value = label.toLowerCase();
        if (seen.has(value)) continue;
        seen.add(value);
        merged.push({ value, label });
    }

    for (const fallback of DEFAULT_CATEGORIES) {
        if (seen.has(fallback.value)) continue;
        seen.add(fallback.value);
        merged.push(fallback);
    }

    return merged;
}

export default function CreateSellerListingPage() {
    const router = useRouter();
    const fileInputRef = useRef(null);
    const [currentUser, setCurrentUser] = useState(() => readCachedUser());
    const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
    const [title, setTitle] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("electronics");
    const [condition, setCondition] = useState("good");
    const [location, setLocation] = useState("Bangladesh");
    const [image, setImage] = useState("");
    const [selectedFileName, setSelectedFileName] = useState("");
    const [description, setDescription] = useState("");
    const [uploadingImage, setUploadingImage] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const loadUser = useCallback(async () => {
        const cached = readCachedUser();
        if (cached) setCurrentUser(cached);

        try {
            const res = await fetch(`${API_BASE}/auth/me`, {
                credentials: "include",
                headers: getAuthHeaders(),
            });
            if (!res.ok) return;
            const data = await res.json();
            const freshUser = data?.user || (data?.email ? data : null);
            if (freshUser) {
                setCurrentUser(freshUser);
                if (typeof window !== "undefined") {
                    localStorage.setItem("bechedaw_user", JSON.stringify(freshUser));
                }
            }
        } catch {
            // Keep cached user on transient network error
        }
    }, []);

    const loadCategories = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/categories`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });
            if (!res.ok) return;
            const data = await res.json().catch(() => ({}));
            const merged = normalizeCategoryOptions(data);
            if (merged.length) {
                setCategories(merged);
            }
        } catch {
            // Keep DEFAULT_CATEGORIES on transient network error
        }
    }, []);

    useEffect(() => {
        loadUser();
        loadCategories();
    }, [loadUser, loadCategories]);

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setError("");
        setSelectedFileName(file.name);
        try {
            setUploadingImage(true);
            const uploaded = await uploadImageToImgBB(file);
            setImage(uploaded.url);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Image upload failed.");
        } finally {
            setUploadingImage(false);
            e.target.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (uploadingImage) {
            setError("Please wait for the image upload to finish.");
            return;
        }

        const numericPrice = Number(price);
        if (!title.trim() || Number.isNaN(numericPrice) || numericPrice < 0) {
            setError("Please enter a valid title and price.");
            return;
        }

        try {
            setSubmitting(true);
            const res = await fetch(`${API_BASE}/listings`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                body: JSON.stringify({
                    title: title.trim(),
                    price: numericPrice,
                    category: category.trim().toLowerCase(),
                    condition: condition.trim().toLowerCase(),
                    location: location.trim() || "Bangladesh",
                    image: image.trim(),
                    images: image.trim() ? [image.trim()] : [],
                    description: description.trim(),
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || "Failed to create listing.");
            }

            router.push("/dashboard/seller/listings");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create listing.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <DashboardShell
            role="seller"
            requireApprovedSeller
            title="Create Listing"
            subtitle="Submit a new item for admin approval before it goes live."
            user={currentUser}
        >
            <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
            >
                {error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                        {error}
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Title
                    </label>
                    <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. iPhone 13 128GB Battery Health 89%"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Price (BDT)
                        </label>
                        <input
                            type="number"
                            min="0"
                            required
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="29500"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Category
                        </label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            {categories.map((cat) => (
                                <option key={cat.value} value={cat.value}>
                                    {cat.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Condition
                        </label>
                        <select
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="like-new">Like New</option>
                            <option value="good">Good</option>
                            <option value="used">Used</option>
                            <option value="fair">Fair</option>
                        </select>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Location
                        </label>
                        <input
                            type="text"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="Dhaka, Bangladesh"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </div>

                    <div className="space-y-2.5">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Upload Image (ImgBB) or Paste URL
                        </label>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            disabled={uploadingImage || submitting}
                            onChange={handleFileUpload}
                            className="sr-only"
                        />

                        <div className="flex flex-col gap-2.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 transition hover:border-emerald-400 hover:bg-emerald-50/30">
                            <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-slate-800">
                                        {uploadingImage
                                            ? "Uploading image to ImgBB..."
                                            : selectedFileName || "Select a photo from your device"}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        PNG, JPG, or WEBP • Auto-hosted on ImgBB
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    disabled={uploadingImage || submitting}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="shrink-0 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {uploadingImage ? "Uploading..." : "Choose File"}
                                </button>
                            </div>

                            <input
                                type="url"
                                value={image}
                                onChange={(e) => setImage(e.target.value)}
                                placeholder="https://i.ibb.co/..."
                                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </div>

                        {image && (
                            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5">
                                <img
                                    src={image}
                                    alt="Listing preview"
                                    className="h-20 w-28 rounded-xl border border-slate-200 object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-slate-800">
                                        Preview ready
                                    </p>
                                    <p className="truncate text-[11px] text-slate-500">
                                        {image}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImage("");
                                            setSelectedFileName("");
                                        }}
                                        className="mt-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700"
                                    >
                                        Remove image
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Description
                    </label>
                    <textarea
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Add battery health, accessories, warranty, or defect details..."
                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>

                <div className="flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => router.push("/dashboard/seller/listings")}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={submitting || uploadingImage}
                        className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                        {submitting ? "Submitting..." : "Submit for Approval"}
                    </button>
                </div>
            </form>
        </DashboardShell>
    );
}