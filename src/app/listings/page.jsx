"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AiAssistantWidget from "@/components/AiAssistantWidget";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const LOCAL_WISHLIST_KEY = "bechedaw_wishlist_ids";

const CATEGORIES = [
    "all",
    "electronics",
    "mobiles",
    "laptops",
    "furniture",
    "vehicles",
    "fashion",
    "books",
];

function getAuthToken() {
    if (typeof window === "undefined") return "";
    return (
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        ""
    );
}

function readLocalWishlist() {
    if (typeof window === "undefined") return [];
    try {
        const raw = JSON.parse(localStorage.getItem(LOCAL_WISHLIST_KEY) || "[]");
        return Array.isArray(raw) ? raw.map(String) : [];
    } catch {
        return [];
    }
}

function writeLocalWishlist(ids) {
    if (typeof window === "undefined") return;
    localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify([...new Set(ids)]));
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

export default function ListingsPage() {
    const router = useRouter();
    const [listings, setListings] = useState([]);
    const [category, setCategory] = useState("all");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [orderingId, setOrderingId] = useState(null);
    const [feedback, setFeedback] = useState("");
    const [wishlistIds, setWishlistIds] = useState([]);
    const [togglingId, setTogglingId] = useState(null);

    const requireLogin = (targetPath = "/listings") => {
        const token = getAuthToken();
        if (token) return true;
        router.push(`/login?callbackUrl=${encodeURIComponent(targetPath)}`);
        return false;
    };

    const loadListings = async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams();
            params.set("includeSold", "true");
            if (category !== "all") params.set("category", category);
            if (search.trim()) params.set("q", search.trim());

            const res = await fetch(`${API_URL}/api/listings?${params.toString()}`, {
                credentials: "include",
                cache: "no-store",
            });

            if (!res.ok) {
                throw new Error("Failed to load marketplace listings.");
            }

            const data = await res.json();
            setListings(data.listings || data || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadListings();
    }, [category]);

    useEffect(() => {
        const localIds = readLocalWishlist();
        setWishlistIds(localIds);

        const token = getAuthToken();
        if (!token) return;

        fetch(`${API_URL}/api/wishlist`, {
            headers: { Authorization: `Bearer ${token}` },
            credentials: "include",
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!Array.isArray(data?.wishlist)) return;
                const serverIds = data.wishlist.map((entry) =>
                    String(entry.listingId || entry._id)
                );
                const merged = [...new Set([...localIds, ...serverIds])];
                setWishlistIds(merged);
                writeLocalWishlist(merged);
            })
            .catch(() => { });
    }, []);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        loadListings();
    };

    const handleCategoryClick = (cat) => {
        if (cat !== "all" && !requireLogin("/listings")) return;
        setCategory(cat);
    };

    const handleToggleWishlist = async (id) => {
        const listingId = String(id);
        if (togglingId === listingId) return;

        const token = getAuthToken();
        const isSaved = wishlistIds.includes(listingId);
        const optimistic = isSaved
            ? wishlistIds.filter((item) => item !== listingId)
            : [...wishlistIds, listingId];

        setWishlistIds(optimistic);
        writeLocalWishlist(optimistic);

        if (!token) {
            setFeedback(
                isSaved ? "Removed from Wishlist." : "Saved to Wishlist (Login to sync)."
            );
            return;
        }

        try {
            setTogglingId(listingId);
            const res = await fetch(`${API_URL}/api/wishlist/toggle`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                credentials: "include",
                body: JSON.stringify({ listingId }),
            });

            if (!res.ok) throw new Error("Could not update wishlist.");
            const data = await res.json();
            const confirmed = data.wishlisted
                ? [...new Set([...wishlistIds, listingId])]
                : wishlistIds.filter((item) => item !== listingId);

            setWishlistIds(confirmed);
            writeLocalWishlist(confirmed);
        } catch {
            setWishlistIds(wishlistIds);
            writeLocalWishlist(wishlistIds);
            setFeedback("Wishlist update failed.");
        } finally {
            setTogglingId(null);
        }
    };

    const handleBuyNow = async (item) => {
        if (!requireLogin("/listings")) return;

        if (isItemSold(item)) {
            setFeedback(`"${item.title}" is already sold.`);
            return;
        }

        const id = item._id || item.id;
        const token = getAuthToken();

        try {
            setOrderingId(id);
            setFeedback("");

            const res = await fetch(`${API_URL}/api/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

            setFeedback(`Order placed for "${item.title}". Go to My Orders to pay.`);
        } catch (err) {
            setFeedback(err instanceof Error ? err.message : "Order request failed.");
        } finally {
            setOrderingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50/80 text-slate-900">
            <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
                <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div className="max-w-2xl">
                            <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                Bechedaw Marketplace
                            </span>
                            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                                Verified Pre-Owned Finds
                            </h1>
                            <p className="mt-2 text-sm text-slate-500">
                                Browse curated second-hand gear across Bangladesh, check live pricing, and order in one click.
                            </p>
                        </div>

                        <form
                            onSubmit={handleSearchSubmit}
                            className="flex w-full max-w-md items-center gap-2"
                        >
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search phones, laptops, desks..."
                                className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                            />
                            <button
                                type="submit"
                                className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
                            >
                                Search
                            </button>
                        </form>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => handleCategoryClick(cat)}
                                    className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${category === cat
                                        ? "bg-slate-900 text-white shadow-xs"
                                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        <Link
                            href="/wishlist"
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                            ♥ Wishlist ({wishlistIds.length})
                        </Link>
                    </div>
                </section>

                {feedback && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-900">
                        <span>{feedback}</span>
                        <Link
                            href="/orders"
                            className="font-semibold underline underline-offset-2"
                        >
                            View My Orders
                        </Link>
                    </div>
                )}

                {error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-80 animate-pulse rounded-3xl border border-slate-200/70 bg-slate-100"
                            />
                        ))}
                    </div>
                ) : listings.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">
                        No listings match your current filter.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {listings.map((item) => {
                            const id = String(item._id || item.id);
                            const isSaved = wishlistIds.includes(id);
                            const sold = isItemSold(item);
                            const image =
                                item.images?.[0] ||
                                item.image ||
                                item.imageUrl ||
                                "https://placehold.co/600x400/f1f5f9/64748b?text=No+Image";

                            return (
                                <article
                                    key={id}
                                    className={`group flex flex-col overflow-hidden rounded-3xl border shadow-sm transition ${sold
                                        ? "border-rose-200/80 bg-slate-50 opacity-85"
                                        : "border-slate-200/80 bg-white hover:-translate-y-0.5 hover:shadow-md"
                                        }`}
                                >
                                    <div className="relative h-48 overflow-hidden bg-slate-100">
                                        <Link
                                            href={`/listings/${id}`}
                                            onClick={(e) => {
                                                if (!requireLogin(`/listings/${id}`)) {
                                                    e.preventDefault();
                                                }
                                            }}
                                        >
                                            <img
                                                src={image}
                                                alt={item.title}
                                                onError={(e) => {
                                                    e.currentTarget.src =
                                                        "https://placehold.co/600x400/f1f5f9/64748b?text=No+Image";
                                                }}
                                                className={`h-full w-full object-cover transition duration-300 ${sold ? "grayscale" : "group-hover:scale-105"
                                                    }`}
                                            />
                                        </Link>

                                        <div className="absolute left-3 top-3 flex items-center gap-1.5">
                                            {item.condition && (
                                                <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold capitalize text-slate-800 shadow-xs backdrop-blur-xs">
                                                    {item.condition}
                                                </span>
                                            )}
                                            {sold && (
                                                <span className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-xs">
                                                    SOLD
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleToggleWishlist(id)}
                                            disabled={togglingId === id}
                                            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
                                            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-xs backdrop-blur-xs transition ${isSaved
                                                ? "bg-rose-500 text-white"
                                                : "bg-white/90 text-slate-700 hover:bg-rose-50 hover:text-rose-600"
                                                }`}
                                        >
                                            {isSaved ? "♥" : "♡"}
                                        </button>
                                    </div>

                                    <div className="flex flex-1 flex-col justify-between p-5">
                                        <div>
                                            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                                                <span className="capitalize">
                                                    {item.category || "general"}
                                                </span>
                                                <span>{item.location || "Bangladesh"}</span>
                                            </div>
                                            <Link
                                                href={`/listings/${id}`}
                                                onClick={(e) => {
                                                    if (!requireLogin(`/listings/${id}`)) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                            >
                                                <h2 className="mt-1.5 line-clamp-1 text-base font-semibold text-slate-900 hover:text-emerald-700">
                                                    {item.title}
                                                </h2>
                                            </Link>
                                            {item.description && (
                                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                                            <div>
                                                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                                                    Price
                                                </p>
                                                <p className="text-lg font-bold text-slate-900">
                                                    ৳{Number(item.price || 0).toLocaleString()}
                                                </p>
                                            </div>

                                            {sold ? (
                                                <span className="inline-flex cursor-not-allowed items-center rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                                                    Sold Out
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={orderingId === id}
                                                    onClick={() => handleBuyNow(item)}
                                                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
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
            </div>

            <AiAssistantWidget />
        </div>
    );
}