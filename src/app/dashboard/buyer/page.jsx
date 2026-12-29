"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { getAuthUser, getCurrentUser } from "@/lib/auth-client";

export default function BuyerDashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState(() => getAuthUser());
    const [checking, setChecking] = useState(true);
    const [listings, setListings] = useState([]);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function init() {
            const freshUser = await getCurrentUser();
            if (!active) return;

            if (!freshUser) {
                router.replace("/login");
                return;
            }

            if (freshUser.role === "seller") {
                router.replace("/dashboard/seller");
                return;
            }

            setUser(freshUser);
            setChecking(false);

            try {
                const data = await apiRequest("/api/listings");
                const items = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.listings)
                        ? data.listings
                        : [];
                if (active) setListings(items);
            } catch (err) {
                if (active) setError(err?.message || "Failed to load listings.");
            }
        }

        init();
        return () => {
            active = false;
        };
    }, [router]);

    const filtered = listings.filter((item) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            String(item.title || "").toLowerCase().includes(q) ||
            String(item.category || "").toLowerCase().includes(q) ||
            String(item.location || "").toLowerCase().includes(q)
        );
    });

    if (checking) {
        return (
            <main className="mx-auto max-w-6xl px-6 py-10">
                <p className="text-sm text-gray-600">Checking buyer access...</p>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-6xl px-6 py-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Buyer Dashboard</h1>
                    <p className="text-sm text-gray-600">
                        Welcome, {user?.name || user?.email} — browse active listings or ask the AI assistant.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Link
                        href="/listings"
                        className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                        Browse Marketplace
                    </Link>
                </div>
            </div>

            <div className="max-w-md">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by title, category, or location..."
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-black"
                />
            </div>

            {error ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((item) => {
                    const img = item.imageUrl || item.image || item.images?.[0];
                    return (
                        <Link
                            key={item._id}
                            href={`/listings/${item._id}`}
                            className="group overflow-hidden rounded-xl border bg-white shadow-sm transition hover:shadow"
                        >
                            <div className="h-44 w-full bg-gray-100">
                                {img ? (
                                    <img
                                        src={img}
                                        alt={item.title || "Listing"}
                                        className="h-full w-full object-cover"
                                    />
                                ) : null}
                            </div>
                            <div className="p-4 space-y-1">
                                <h2 className="font-semibold text-gray-900 group-hover:underline">
                                    {item.title}
                                </h2>
                                <p className="text-sm font-medium text-gray-800">৳ {item.price}</p>
                                <p className="text-xs text-gray-500">
                                    {item.category} {item.location ? `• ${item.location}` : ""}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </section>
        </main>
    );
}