"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { uploadImageToImgBB } from "@/lib/imagebb";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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

export default function CreateSellerListingPage() {
    const router = useRouter();
    const [currentUser, setCurrentUser] = useState(() => readCachedUser());
    const [title, setTitle] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("electronics");
    const [condition, setCondition] = useState("good");
    const [location, setLocation] = useState("Bangladesh");
    const [image, setImage] = useState("");
    const [description, setDescription] = useState("");
    const [uploadingImage, setUploadingImage] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const loadUser = useCallback(async () => {
        const cached = readCachedUser();
        if (cached) setCurrentUser(cached);

        try {
            const res = await fetch(`${API_URL}/api/auth/me`, {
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

    useEffect(() => {
        loadUser();
    }, [loadUser]);

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setError("");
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
            const res = await fetch(`${API_URL}/api/listings`, {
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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
                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Category
                        </label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        >
                            <option value="electronics">Electronics</option>
                            <option value="mobiles">Mobiles</option>
                            <option value="laptops">Laptops</option>
                            <option value="furniture">Furniture</option>
                            <option value="vehicles">Vehicles</option>
                            <option value="fashion">Fashion</option>
                            <option value="books">Books</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Condition
                        </label>
                        <select
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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
                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Upload Image (ImgBB) or Paste URL
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingImage || submitting}
                            onChange={handleFileUpload}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-100 file:px-3.5 file:py-2 file:font-semibold file:text-slate-800 hover:file:bg-slate-200"
                        />
                        <input
                            type="url"
                            value={image}
                            onChange={(e) => setImage(e.target.value)}
                            placeholder="https://i.ibb.co/..."
                            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        {uploadingImage && (
                            <p className="text-xs text-slate-500">Uploading to ImgBB...</p>
                        )}
                        {image && (
                            <img
                                src={image}
                                alt="Listing preview"
                                className="h-28 w-40 rounded-xl border border-slate-200 object-cover"
                            />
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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