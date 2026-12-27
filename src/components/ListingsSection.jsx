"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

const CATEGORIES = [
    "Electronics",
    "Furniture",
    "Vehicles",
    "Books",
    "Fashion",
    "Home Appliances",
];

const CONDITIONS = ["new", "like-new", "used", "refurbished"];

export default function ListingsSection({ showFilters = true, limit = 9 }) {
    const [filters, setFilters] = useState({
        q: "",
        category: "",
        condition: "",
        location: "",
        minPrice: "",
        maxPrice: "",
        sort: "newest",
        page: 1,
        limit,
    });

    const [listings, setListings] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadListings() {
            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams();
                Object.entries(filters).forEach(([key, val]) => {
                    if (val !== "" && val !== null && val !== undefined) {
                        params.set(key, String(val));
                    }
                });

                const data = await apiRequest(`/api/listings?${params.toString()}`);
                if (!active) return;

                const items = Array.isArray(data)
                    ? data
                    : data.listings || data.data || data.items || [];

                setListings(items);
                setTotalCount(data.total ?? data.totalCount ?? items.length);
                setTotalPages(Math.max(1, data.totalPages || 1));
            } catch (err) {
                if (!active) return;
                setError(err.message || "Failed to load listings");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadListings();
        return () => {
            active = false;
        };
    }, [filters, retryKey]);

    function handleChange(key, value) {
        setFilters((prev) => ({
            ...prev,
            [key]: value,
            page: 1,
        }));
    }

    function handleReset() {
        setFilters({
            q: "",
            category: "",
            condition: "",
            location: "",
            minPrice: "",
            maxPrice: "",
            sort: "newest",
            page: 1,
            limit,
        });
    }

    return (
        <section className="mx-auto max-w-7xl px-4 py-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">
                        {showFilters ? "Browse Listings" : "Featured Listings"}
                    </h2>
                    <p className="text-sm text-gray-600">
                        Latest listings connected to the Express & MongoDB backend
                    </p>
                </div>
                <span className="text-sm font-medium text-gray-700">
                    {loading ? "Loading..." : `${totalCount} items found`}
                </span>
            </div>

            {showFilters && (
                <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
                    <input
                        type="text"
                        value={filters.q}
                        onChange={(e) => handleChange("q", e.target.value)}
                        placeholder="Search title or description..."
                        className="rounded-lg border px-3 py-2 text-sm lg:col-span-2"
                    />

                    <select
                        value={filters.category}
                        onChange={(e) => handleChange("category", e.target.value)}
                        className="rounded-lg border px-3 py-2 text-sm"
                    >
                        <option value="">All Categories</option>
                        {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.condition}
                        onChange={(e) => handleChange("condition", e.target.value)}
                        className="rounded-lg border px-3 py-2 text-sm"
                    >
                        <option value="">Any Condition</option>
                        {CONDITIONS.map((cond) => (
                            <option key={cond} value={cond}>
                                {cond}
                            </option>
                        ))}
                    </select>

                    <input
                        type="text"
                        value={filters.location}
                        onChange={(e) => handleChange("location", e.target.value)}
                        placeholder="Location (e.g. Dhaka)"
                        className="rounded-lg border px-3 py-2 text-sm"
                    />

                    <select
                        value={filters.sort}
                        onChange={(e) => handleChange("sort", e.target.value)}
                        className="rounded-lg border px-3 py-2 text-sm"
                    >
                        <option value="newest">Newest</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                        <option value="popular">Most Popular</option>
                    </select>

                    <input
                        type="number"
                        min="0"
                        value={filters.minPrice}
                        onChange={(e) => handleChange("minPrice", e.target.value)}
                        placeholder="Min Price (৳)"
                        className="rounded-lg border px-3 py-2 text-sm"
                    />

                    <input
                        type="number"
                        min="0"
                        value={filters.maxPrice}
                        onChange={(e) => handleChange("maxPrice", e.target.value)}
                        placeholder="Max Price (৳)"
                        className="rounded-lg border px-3 py-2 text-sm"
                    />

                    <button
                        type="button"
                        onClick={handleReset}
                        className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-gray-50 lg:col-span-2"
                    >
                        Reset Filters
                    </button>
                </div>
            )}

            {error && (
                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => setRetryKey((k) => k + 1)}
                        className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-white"
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="h-72 animate-pulse rounded-xl border bg-gray-100"
                        />
                    ))}
                </div>
            ) : listings.length === 0 ? (
                <div className="rounded-xl border border-dashed p-10 text-center">
                    <p className="text-base font-semibold">No listings found</p>
                    <p className="mt-1 text-sm text-gray-500">
                        Try adjusting your filters or search query.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {listings.map((item) => {
                        const id = item._id || item.id;
                        const imgSrc = item.images?.[0] || item.image || "";

                        return (
                            <article
                                key={id}
                                className="flex h-full flex-col justify-between overflow-hidden rounded-xl border bg-white shadow-sm"
                            >
                                <div>
                                    {imgSrc && (
                                        <img
                                            src={imgSrc}
                                            alt={item.title || "Listing"}
                                            className="h-44 w-full object-cover bg-gray-100"
                                        />
                                    )}
                                    <div className="p-4">
                                        <div className="mb-2 flex items-center justify-between text-xs">
                                            <span className="rounded bg-gray-100 px-2 py-0.5 font-medium">
                                                {item.category || "GENERAL"}
                                            </span>
                                            <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                                                {item.condition || "used"}
                                            </span>
                                        </div>
                                        <h3 className="line-clamp-1 text-lg font-semibold">
                                            {item.title}
                                        </h3>
                                        <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t px-4 py-3">
                                    <div>
                                        <p className="text-base font-bold">
                                            ৳ {Number(item.price || 0).toLocaleString()}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {item.location || "Bangladesh"}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/listings/${id}`}
                                        className="rounded-lg bg-black px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800"
                                    >
                                        View Details
                                    </Link>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {showFilters && totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                        type="button"
                        disabled={filters.page <= 1}
                        onClick={() =>
                            setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
                        }
                        className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40"
                    >
                        Previous
                    </button>

                    {Array.from({ length: totalPages }).map((_, idx) => {
                        const pageNum = idx + 1;
                        return (
                            <button
                                key={pageNum}
                                type="button"
                                onClick={() => setFilters((prev) => ({ ...prev, page: pageNum }))}
                                className={`rounded-lg border px-3 py-1.5 text-sm ${filters.page === pageNum
                                        ? "border-black bg-black text-white"
                                        : "hover:bg-gray-50"
                                    }`}
                            >
                                {pageNum}
                            </button>
                        );
                    })}

                    <button
                        type="button"
                        disabled={filters.page >= totalPages}
                        onClick={() =>
                            setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                        }
                        className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40"
                    >
                        Next
                    </button>
                </div>
            )}
        </section>
    );
}