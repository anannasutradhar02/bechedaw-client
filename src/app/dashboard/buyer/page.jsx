"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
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

            const role = String(freshUser.role || "").toLowerCase();
            const sellerStatus = String(freshUser.sellerStatus || "").toLowerCase();

            if (role === "admin" || (role === "seller" && sellerStatus === "approved")) {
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
            <DashboardShell
                role="user"
                title="Buyer Dashboard"
                subtitle="Checking buyer access..."
                user={user}
            >
                <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
            </DashboardShell>
        );
    }

    return (
        <DashboardShell
            role="user"
            title="Buyer Dashboard"
            subtitle={`Welcome, ${user?.name || user?.email} — browse active listings or manage your orders.`}
            user={user}
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="w-full max-w-md">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by title, category, or location..."
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-slate-900"
                    />
                </div>
                <Link
                    href="/listings"
                    className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                    Browse Marketplace
                </Link>
            </div>

            {error ? (
                <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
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
                            className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow"
                        >
                            <div className="h-44 w-full bg-slate-100">
                                {img ? (
                                    <img
                                        src={img}
                                        alt={item.title || "Listing"}
                                        className="h-full w-full object-cover"
                                    />
                                ) : null}
                            </div>
                            <div className="space-y-1 p-4">
                                <h2 className="font-semibold text-slate-900 group-hover:underline">
                                    {item.title}
                                </h2>
                                <p className="text-sm font-bold tabular-nums text-slate-900">
                                    ৳{Number(item.price || 0).toLocaleString()}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {item.category} {item.location ? `• ${item.location}` : ""}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </section>
        </DashboardShell>
    );
}