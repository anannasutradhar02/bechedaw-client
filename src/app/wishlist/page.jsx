"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

const LOCAL_WISHLIST_KEY = "bechedaw_wishlist_ids";
const FALLBACK_IMAGE =
    "https://placehold.co/600x400/f1f5f9/64748b?text=No+Image";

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

function getListingImage(item) {
    const candidates = [
        ...(Array.isArray(item?.images) ? item.images : []),
        item?.image,
        item?.imageUrl,
        item?.thumbnail,
    ];
    const valid = candidates.find(
        (src) => typeof src === "string" && src.trim().length > 0
    );
    return valid ? valid.trim() : FALLBACK_IMAGE;
}

export default function WishlistPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [removingId, setRemovingId] = useState(null);
    const [orderingId, setOrderingId] = useState(null);
    const [addresses, setAddresses] = useState({});

    async function loadWishlist() {
        setLoading(true);
        setError("");

        const token = getAuthToken();
        const localIds = readLocalWishlist();

        try {
            if (token) {
                const data = await apiRequest("/api/wishlist", { token });
                const serverListings = Array.isArray(data?.listings) ? data.listings : [];
                const entries = Array.isArray(data?.wishlist) ? data.wishlist : [];
                const ids = entries.map((e) => String(e.listingId || e._id));

                if (serverListings.length > 0) {
                    setItems(serverListings);
                    writeLocalWishlist(ids);
                    return;
                }

                if (ids.length > 0) {
                    const allData = await apiRequest("/api/listings?includeAll=true");
                    const allListings = Array.isArray(allData?.listings)
                        ? allData.listings
                        : [];
                    setItems(
                        allListings.filter((item) => ids.includes(String(item._id || item.id)))
                    );
                    writeLocalWishlist(ids);
                    return;
                }
            }

            if (localIds.length > 0) {
                const allData = await apiRequest("/api/listings?includeAll=true");
                const allListings = Array.isArray(allData?.listings)
                    ? allData.listings
                    : [];
                setItems(
                    allListings.filter((item) =>
                        localIds.includes(String(item._id || item.id))
                    )
                );
            } else {
                setItems([]);
            }
        } catch (err) {
            setError(err?.message || "Wishlist load kora jayni.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadWishlist();
    }, []);

    async function handleRemove(listingId) {
        const id = String(listingId);
        if (removingId === id) return;

        setNotice("");
        setRemovingId(id);

        const token = getAuthToken();
        const prevItems = items;
        const nextItems = items.filter((item) => String(item._id || item.id) !== id);
        setItems(nextItems);
        writeLocalWishlist(nextItems.map((item) => String(item._id || item.id)));

        try {
            if (token) {
                await apiRequest("/api/wishlist/toggle", {
                    method: "POST",
                    token,
                    body: JSON.stringify({ listingId: id }),
                });
            }
            setNotice("Wishlist thake item remove hoyeche.");
        } catch (err) {
            setItems(prevItems);
            writeLocalWishlist(prevItems.map((item) => String(item._id || item.id)));
            setNotice(err?.message || "Remove korte somossa hoyeche.");
        } finally {
            setRemovingId(null);
        }
    }

    async function handleOrder(item) {
        const id = String(item._id || item.id);
        const token = getAuthToken();
        const shippingAddress = (addresses[id] || "").trim();

        setNotice("");
        if (!shippingAddress) {
            setNotice("Order korar age shipping address dao.");
            return;
        }

        setOrderingId(id);
        try {
            const res = await apiRequest("/api/orders", {
                method: "POST",
                token: token || undefined,
                body: JSON.stringify({
                    listingId: id,
                    quantity: 1,
                    shippingAddress,
                }),
            });

            if (res?.checkoutUrl) {
                window.location.href = res.checkoutUrl;
                return;
            }

            setNotice(`"${item.title}"-er order create hoyeche.`);
        } catch (err) {
            setNotice(err?.message || "Order korte somossa hoyeche.");
        } finally {
            setOrderingId(null);
        }
    }

    return (
        <section className="min-h-screen bg-slate-50 py-10 text-slate-900">
            <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div>
                        <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                            Saved Items
                        </span>
                        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
                            My Wishlist ({items.length})
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Save products you like and place an order whenever you are ready.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            href="/listings"
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Browse Listings
                        </Link>
                        <Link
                            href="/dashboard/user/orders"
                            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
                        >
                            My Orders
                        </Link>
                    </div>
                </div>

                {notice && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900">
                        {notice}
                    </div>
                )}

                {error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-800">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white"
                            />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                        <h2 className="text-xl font-bold text-slate-900">
                            Your wishlist is empty
                        </h2>
                        <p className="mt-2 text-sm text-slate-500">
                            Listing details ba browse page thake heart button-e click kore item save koro.
                        </p>
                        <Link
                            href="/listings"
                            className="mt-6 inline-block rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
                        >
                            Explore Listings
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => {
                            const id = String(item._id || item.id);
                            const image = getListingImage(item);

                            return (
                                <article
                                    key={id}
                                    className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"
                                >
                                    <Link
                                        href={`/listings/${id}`}
                                        className="relative h-48 overflow-hidden bg-slate-100"
                                    >
                                        <img
                                            src={image}
                                            alt={item.title}
                                            onError={(e) => {
                                                e.currentTarget.src = FALLBACK_IMAGE;
                                            }}
                                            className="h-full w-full object-cover transition duration-300 hover:scale-105"
                                        />
                                    </Link>

                                    <div className="flex flex-1 flex-col justify-between p-5">
                                        <div>
                                            <div className="flex items-center justify-between text-xs text-slate-400">
                                                <span className="capitalize">
                                                    {item.category || "general"}
                                                </span>
                                                <span className="capitalize">
                                                    {item.condition || "used"}
                                                </span>
                                            </div>
                                            <Link href={`/listings/${id}`}>
                                                <h2 className="mt-1.5 line-clamp-1 text-lg font-bold text-slate-900 hover:text-emerald-700">
                                                    {item.title}
                                                </h2>
                                            </Link>
                                            <p className="mt-2 text-2xl font-extrabold text-slate-900">
                                                ৳ {Number(item.price || 0).toLocaleString()}
                                            </p>
                                        </div>

                                        <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
                                            <input
                                                type="text"
                                                value={addresses[id] || ""}
                                                onChange={(e) =>
                                                    setAddresses((prev) => ({
                                                        ...prev,
                                                        [id]: e.target.value,
                                                    }))
                                                }
                                                placeholder="Shipping address (House, Road, Dhaka)"
                                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                                            />

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={orderingId === id}
                                                    onClick={() => handleOrder(item)}
                                                    className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                                                >
                                                    {orderingId === id ? "Ordering..." : "Order Now"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={removingId === id}
                                                    onClick={() => handleRemove(id)}
                                                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                                >
                                                    {removingId === id ? "..." : "Remove"}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}