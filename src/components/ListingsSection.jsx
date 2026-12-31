"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const DEFAULT_CATEGORIES = [
    "Electronics",
    "Furniture",
    "Vehicles",
    "Books",
    "Fashion",
    "Home Appliances",
];

const CONDITIONS = ["new", "like-new", "used", "refurbished"];

const CONDITION_STYLES = {
    new: "bg-emerald-500/90 text-white",
    "like-new": "bg-teal-500/90 text-white",
    refurbished: "bg-sky-500/90 text-white",
    used: "bg-slate-900/80 text-white",
};

function getAuthToken() {
    if (typeof window === "undefined") return "";
    return (
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        ""
    );
}

function isItemSold(item) {
    const status = String(item?.status || item?.listingStatus || "").toLowerCase();
    const stock = item?.stock ?? item?.quantity;
    return (
        status === "sold" ||
        Boolean(item?.isSold) ||
        (stock !== undefined && Number(stock) <= 0)
    );
}

function normalizeCategoryNames(data) {
    const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.categories)
            ? data.categories
            : Array.isArray(data?.data)
                ? data.data
                : [];

    const names = [];
    const seen = new Set();

    for (const item of rawList) {
        if (typeof item === "object" && item && item.isActive === false) continue;
        const name =
            typeof item === "string"
                ? item.trim()
                : String(item?.name || item?.title || item?.categoryName || "").trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        names.push(name);
    }

    return names;
}

export default function ListingsSection({
    showFilters = true,
    limit = 6,
    category = "",
    onCategoryChange,
}) {
    const router = useRouter();
    const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
    const [filters, setFilters] = useState({
        q: "",
        category: category || "",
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
    const [orderingId, setOrderingId] = useState(null);
    const [feedback, setFeedback] = useState("");

    useEffect(() => {
        setFilters((prev) => {
            const nextCategory = category || "";
            if (prev.category === nextCategory && prev.limit === limit) return prev;
            return {
                ...prev,
                category: nextCategory,
                limit,
                page: 1,
            };
        });
    }, [category, limit]);

    useEffect(() => {
        let active = true;

        async function loadCategories() {
            try {
                const data = await apiRequest("/api/categories");
                if (!active) return;
                const names = normalizeCategoryNames(data);
                if (!names.length) return;

                const merged = [...names];
                const seen = new Set(names.map((n) => n.toLowerCase()));
                for (const fallback of DEFAULT_CATEGORIES) {
                    if (!seen.has(fallback.toLowerCase())) {
                        merged.push(fallback);
                    }
                }
                setCategories(merged);
            } catch {
                // Keep DEFAULT_CATEGORIES on error
            }
        }

        loadCategories();
        return () => {
            active = false;
        };
    }, []);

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
                const pagination = data.pagination || {};

                setListings(items);
                setTotalCount(
                    pagination.totalCount ?? data.total ?? data.totalCount ?? items.length
                );
                setTotalPages(
                    Math.max(1, pagination.totalPages || data.totalPages || 1)
                );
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
        if (key === "category" && typeof onCategoryChange === "function") {
            onCategoryChange(value);
        }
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
        if (typeof onCategoryChange === "function") {
            onCategoryChange("");
        }
    }

    async function handleOrderNow(item) {
        const id = String(item._id || item.id);
        const token = getAuthToken();

        if (!token) {
            router.push(`/login?callbackUrl=${encodeURIComponent("/listings")}`);
            return;
        }

        if (isItemSold(item)) {
            setFeedback(`"${item.title}" is already sold.`);
            return;
        }

        try {
            setOrderingId(id);
            setFeedback("");

            const res = await fetch(`${API_URL}/api/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                credentials: "include",
                body: JSON.stringify({
                    listingId: id,
                    quantity: 1,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Could not create order.");
            }

            const createdOrderId = data?.orderId || data?.order?._id || data?.order?.id;
            const targetUrl = createdOrderId
                ? `/orders?payOrderId=${encodeURIComponent(String(createdOrderId))}`
                : "/orders";
            router.push(targetUrl);
        } catch (err) {
            setFeedback(err instanceof Error ? err.message : "Order request failed.");
        } finally {
            setOrderingId(null);
        }
    }

    const categoryOptions =
        filters.category &&
            !categories.some((c) => c.toLowerCase() === filters.category.toLowerCase())
            ? [filters.category, ...categories]
            : categories;

    return (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {showFilters ? "Verified Marketplace" : "Curated Selection"}
                    </span>
                    <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">
                        {showFilters ? "Browse Listings" : "Featured Listings"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Discover quality pre-owned items from trusted sellers across Bangladesh
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs">
                        {loading ? "Loading..." : `${totalCount} items found`}
                    </span>
                    {!showFilters && (
                        <Link
                            href="/listings"
                            className="rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600"
                        >
                            View All →
                        </Link>
                    )}
                </div>
            </div>

            {showFilters && (
                <div className="mb-8 grid grid-cols-1 gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] sm:grid-cols-2 lg:grid-cols-6">
                    <input
                        type="text"
                        value={filters.q}
                        onChange={(e) => handleChange("q", e.target.value)}
                        placeholder="Search title or description..."
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 lg:col-span-2"
                    />

                    <select
                        value={filters.category}
                        onChange={(e) => handleChange("category", e.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                    >
                        <option value="">All Categories</option>
                        {categoryOptions.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.condition}
                        onChange={(e) => handleChange("condition", e.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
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
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                    />

                    <select
                        value={filters.sort}
                        onChange={(e) => handleChange("sort", e.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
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
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                    />

                    <input
                        type="number"
                        min="0"
                        value={filters.maxPrice}
                        onChange={(e) => handleChange("maxPrice", e.target.value)}
                        placeholder="Max Price (৳)"
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                    />

                    <button
                        type="button"
                        onClick={handleReset}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 lg:col-span-2"
                    >
                        Reset Filters
                    </button>
                </div>
            )}

            {feedback && (
                <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-800">
                    {feedback}
                </div>
            )}

            {error && (
                <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => setRetryKey((k) => k + 1)}
                        className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white"
                        >
                            <div className="h-52 animate-pulse bg-slate-100" />
                            <div className="space-y-3 p-5">
                                <div className="h-5 w-2/3 animate-pulse rounded-lg bg-slate-100" />
                                <div className="h-4 w-full animate-pulse rounded-lg bg-slate-100" />
                                <div className="flex justify-between pt-3">
                                    <div className="h-6 w-24 animate-pulse rounded-lg bg-slate-100" />
                                    <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : listings.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
                    <p className="text-lg font-bold text-slate-900">No listings found</p>
                    <p className="mt-1 text-sm text-slate-500">
                        Try adjusting your filters or search query.
                    </p>
                    {showFilters && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-600"
                        >
                            Clear All Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {listings.map((item) => {
                        const id = String(item._id || item.id);
                        const sold = isItemSold(item);
                        const imgSrc =
                            item.images?.[0] ||
                            item.image ||
                            "https://placehold.co/600x400/0f172a/e2e8f0?text=Bechedaw";
                        const conditionKey = String(item.condition || "used").toLowerCase();
                        const badgeClass =
                            CONDITION_STYLES[conditionKey] || CONDITION_STYLES.used;

                        return (
                            <article
                                key={id}
                                className="group flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_20px_35px_-12px_rgba(15,23,42,0.12)]"
                            >
                                <div>
                                    <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                                        <img
                                            src={imgSrc}
                                            alt={item.title || "Listing"}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent" />
                                        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                                            <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-md">
                                                {item.category || "General"}
                                            </span>
                                            <span
                                                className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize shadow-xs backdrop-blur-md ${badgeClass}`}
                                            >
                                                {item.condition || "used"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-5">
                                        <h3 className="line-clamp-1 text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-emerald-700">
                                            {item.title}
                                        </h3>
                                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">
                                            {item.description || "Verified pre-owned listing ready for pickup or delivery."}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4">
                                    <div>
                                        <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums">
                                            ৳{Number(item.price || 0).toLocaleString()}
                                        </p>
                                        <p className="text-xs font-medium text-slate-500">
                                            {item.location || "Bangladesh"}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Link
                                            href={`/listings/${id}`}
                                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                        >
                                            View Details
                                        </Link>
                                        {sold ? (
                                            <span className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                                                Sold Out
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={orderingId === id}
                                                onClick={() => handleOrderNow(item)}
                                                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-emerald-600 disabled:opacity-50"
                                            >
                                                {orderingId === id ? "Ordering..." : "Order Now"}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {showFilters && totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                        type="button"
                        disabled={filters.page <= 1}
                        onClick={() =>
                            setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
                        }
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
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
                                className={`h-9 w-9 rounded-xl border text-xs font-semibold transition ${filters.page === pageNum
                                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                    >
                        Next
                    </button>
                </div>
            )}
        </section>
    );
}