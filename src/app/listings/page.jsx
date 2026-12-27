"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AiAssistantWidget from "@/components/AiAssistantWidget";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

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

export default function ListingsPage() {
    const [listings, setListings] = useState([]);
    const [category, setCategory] = useState("all");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [orderingId, setOrderingId] = useState(null);
    const [feedback, setFeedback] = useState("");

    const loadListings = async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams();
            if (category !== "all") params.set("category", category);
            if (search.trim()) params.set("q", search.trim());

            const res = await fetch(`${API_URL}/api/listings?${params.toString()}`, {
                credentials: "include",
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

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        loadListings();
    };

    const handleBuyNow = async (item) => {
        const id = item._id || item.id;
        try {
            setOrderingId(id);
            setFeedback("");

            const res = await fetch(`${API_URL}/api/orders`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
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
            setFeedback(
                err instanceof Error ? err.message : "Order request failed."
            );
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

                    <div className="mt-6 flex flex-wrap gap-2">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setCategory(cat)}
                                className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${category === cat
                                        ? "bg-slate-900 text-white shadow-xs"
                                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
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
                            const id = item._id || item.id;
                            const image =
                                item.images?.[0] ||
                                item.imageUrl ||
                                "https://placehold.co/600x400/f1f5f9/64748b?text=Bechedaw+Item";

                            return (
                                <article
                                    key={id}
                                    className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div className="relative h-48 overflow-hidden bg-slate-100">
                                        <img
                                            src={image}
                                            alt={item.title}
                                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                        />
                                        {item.condition && (
                                            <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold capitalize text-slate-800 shadow-xs backdrop-blur-xs">
                                                {item.condition}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-1 flex-col justify-between p-5">
                                        <div>
                                            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                                                <span className="capitalize">
                                                    {item.category || "general"}
                                                </span>
                                                <span>{item.location || "Bangladesh"}</span>
                                            </div>
                                            <h2 className="mt-1.5 line-clamp-1 text-base font-semibold text-slate-900">
                                                {item.title}
                                            </h2>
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

                                            <button
                                                type="button"
                                                disabled={orderingId === id}
                                                onClick={() => handleBuyNow(item)}
                                                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                                            >
                                                {orderingId === id ? "Ordering..." : "Order Now"}
                                            </button>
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