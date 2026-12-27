"use client";

import { useState } from "react";
import { uploadImageToImgBB } from "@/lib/imagebb";
import { apiRequest } from "@/lib/api";

export default function SellerListingForm({ onCreated }) {
    const [title, setTitle] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("Electronics");
    const [condition, setCondition] = useState("Used - Good");
    const [location, setLocation] = useState("");
    const [description, setDescription] = useState("");
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [statusText, setStatusText] = useState("");
    const [error, setError] = useState("");

    function handleFileChange(e) {
        const file = e.target.files?.[0] || null;
        setError("");
        setImageFile(file);

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        } else {
            setPreviewUrl("");
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setStatusText("");

        if (!imageFile) {
            setError("Please select a product image first.");
            return;
        }

        setSubmitting(true);
        try {
            setStatusText("Uploading image to ImgBB...");
            const uploaded = await uploadImageToImgBB(imageFile);

            setStatusText("Saving listing...");
            const payload = {
                title: title.trim(),
                price: Number(price),
                category,
                condition,
                location: location.trim(),
                description: description.trim(),
                imageUrl: uploaded.url,
                imageDeleteUrl: uploaded.deleteUrl,
            };

            const created = await apiRequest("/api/listings", {
                method: "POST",
                body: payload,
            });

            setTitle("");
            setPrice("");
            setLocation("");
            setDescription("");
            setImageFile(null);
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                setPreviewUrl("");
            }
            setStatusText("Listing published successfully!");

            if (typeof onCreated === "function") {
                onCreated(created);
            }
        } catch (err) {
            setError(err?.message || "Failed to create listing.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="rounded-xl border bg-white p-6 shadow-sm space-y-4"
        >
            <div className="space-y-1">
                <h2 className="text-xl font-semibold">Post a New Listing</h2>
                <p className="text-sm text-gray-600">
                    Upload a clear photo and add accurate details so buyers and AI search can find it.
                </p>
            </div>

            {error ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                </p>
            ) : null}

            {statusText && !error ? (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    {statusText}
                </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="title" className="text-sm font-medium text-gray-700">
                        Title
                    </label>
                    <input
                        id="title"
                        type="text"
                        required
                        placeholder="e.g. Logitech Wireless Mouse"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                    />
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="price" className="text-sm font-medium text-gray-700">
                        Price (BDT)
                    </label>
                    <input
                        id="price"
                        type="number"
                        min="0"
                        step="any"
                        required
                        placeholder="1200"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                    />
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="location" className="text-sm font-medium text-gray-700">
                        Location
                    </label>
                    <input
                        id="location"
                        type="text"
                        required
                        placeholder="Dhaka / Banani"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                    />
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="category" className="text-sm font-medium text-gray-700">
                        Category
                    </label>
                    <select
                        id="category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-black"
                    >
                        <option value="Electronics">Electronics</option>
                        <option value="Furniture">Furniture</option>
                        <option value="Fashion">Fashion</option>
                        <option value="Books">Books</option>
                        <option value="Vehicles">Vehicles</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="condition" className="text-sm font-medium text-gray-700">
                        Condition
                    </label>
                    <select
                        id="condition"
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                        className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-black"
                    >
                        <option value="New">New</option>
                        <option value="Like New">Like New</option>
                        <option value="Used - Good">Used - Good</option>
                        <option value="Used - Fair">Used - Fair</option>
                    </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="image" className="text-sm font-medium text-gray-700">
                        Product Image
                    </label>
                    <input
                        id="image"
                        type="file"
                        accept="image/*"
                        required
                        onChange={handleFileChange}
                        className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-gray-200"
                    />
                    {previewUrl ? (
                        <img
                            src={previewUrl}
                            alt="Preview"
                            className="mt-2 h-40 w-40 rounded-lg border object-cover"
                        />
                    ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="description" className="text-sm font-medium text-gray-700">
                        Description
                    </label>
                    <textarea
                        id="description"
                        rows={4}
                        required
                        placeholder="Mention specs, usage duration, defects (if any), and pickup details."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                    />
                </div>
            </div>

            <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-black py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
                {submitting ? statusText || "Publishing..." : "Publish Listing"}
            </button>
        </form>
    );
}