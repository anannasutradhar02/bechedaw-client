"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SellerListingForm from "@/components/SellerListingForm";
import { apiRequest } from "@/lib/api";
import { getAuthUser, getCurrentUser } from "@/lib/auth";

export default function SellerDashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState(() => getAuthUser());
    const [checking, setChecking] = useState(true);
    const [listings, setListings] = useState([]);
    const [loadingListings, setLoadingListings] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState("");

    async function loadMyListings(sellerEmail) {
        try {
            setLoadingListings(true);
            setError("");
            const query = sellerEmail
                ? `?sellerEmail=${encodeURIComponent(sellerEmail)}&all=true`
                : "?all=true";
            const data = await apiRequest(`/api/listings${query}`);
            const items = Array.isArray(data)
                ? data
                : Array.isArray(data?.listings)
                    ? data.listings
                    : [];
            setListings(items);
        } catch (err) {
            setError(err?.message || "Failed to load listings");
        } finally {
            setLoadingListings(false);
        }
    }

    useEffect(() => {
        let active = true;

        async function init() {
            const freshUser = await getCurrentUser();
            if (!active) return;

            if (!freshUser) {
                router.replace("/login");
                return;
            }

            if (freshUser.role !== "seller") {
                router.replace("/dashboard/buyer");
                return;
            }

            setUser(freshUser);
            setChecking(false);
            await loadMyListings(freshUser.email || "");
        }

        init();
        return () => {
            active = false;
        };
    }, [router]);

    async function handleCreated() {
        await loadMyListings(user?.email || "");
    }

    async function handleToggleStatus(item) {
        const nextStatus = item.status === "sold" ? "active" : "sold";
        try {
            setError("");
            setBusyId(item._id);
            await apiRequest(`/api/listings/${item._id}`, {
                method: "PATCH",
                body: { status: nextStatus },
            });
            setListings((prev) =>
                prev.map((row) =>
                    row._id === item._id ? { ...row, status: nextStatus } : row
                )
            );
        } catch (err) {
            setError(err?.message || "Could not update listing status.");
        } finally {
            setBusyId("");
        }
    }

    async function handleDelete(id) {
        const ok = window.confirm("Delete this listing?");
        if (!ok) return;

        try {
            setError("");
            setBusyId(id);
            await apiRequest(`/api/listings/${id}`, { method: "DELETE" });
            setListings((prev) => prev.filter((item) => item._id !== id));
        } catch (err) {
            setError(err?.message || "Could not delete listing.");
        } finally {
            setBusyId("");
        }
    }

    if (checking) {
        return (
            <main className="mx-auto max-w-6xl px-6 py-10">
                <p className="text-sm text-gray-600">Checking seller access...</p>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-6xl px-6 py-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Seller Dashboard</h1>
                    <p className="text-sm text-gray-600">
                        Welcome, {user?.name || user?.email} — create new listings and manage your active items.
                    </p>
                </div>
                <Link href="/listings" className="text-sm font-medium underline">
                    View Marketplace
                </Link>
            </div>

            <SellerListingForm onCreated={handleCreated} />

            {error ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900">Your Listings</h2>

                {loadingListings ? (
                    <p className="mt-4 text-sm text-gray-500">Loading listings...</p>
                ) : listings.length === 0 ? (
                    <p className="mt-4 text-sm text-gray-500">No listings found yet.</p>
                ) : (
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="py-2 pr-4">Title</th>
                                    <th className="py-2 pr-4">Category</th>
                                    <th className="py-2 pr-4">Price</th>
                                    <th className="py-2 pr-4">Status</th>
                                    <th className="py-2 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {listings.map((item) => {
                                    const isBusy = busyId === item._id;
                                    return (
                                        <tr key={item._id}>
                                            <td className="py-3 pr-4 font-medium">
                                                <Link
                                                    href={`/listings/${item._id}`}
                                                    className="hover:underline"
                                                >
                                                    {item.title}
                                                </Link>
                                            </td>
                                            <td className="py-3 pr-4">{item.category}</td>
                                            <td className="py-3 pr-4">৳ {item.price}</td>
                                            <td className="py-3 pr-4 capitalize">
                                                {item.status || "active"}
                                            </td>
                                            <td className="py-3 text-right space-x-3">
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleToggleStatus(item)}
                                                    className="text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
                                                >
                                                    {item.status === "sold" ? "Mark Active" : "Mark Sold"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleDelete(item._id)}
                                                    className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}