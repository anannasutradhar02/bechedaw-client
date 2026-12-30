"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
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

export default function UserProfilePage() {
    const [user, setUser] = useState(() => readCachedUser());
    const [form, setForm] = useState({
        name: "",
        phone: "",
        address: "",
        bio: "",
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const syncUserState = useCallback((freshUser) => {
        if (!freshUser) return;
        setUser(freshUser);
        setForm({
            name: freshUser.name || "",
            phone: freshUser.phone || "",
            address: freshUser.address || freshUser.shippingAddress || "",
            bio: freshUser.bio || "",
        });
        if (typeof window !== "undefined") {
            localStorage.setItem("bechedaw_user", JSON.stringify(freshUser));
        }
    }, []);

    const loadProfile = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const cached = readCachedUser();
            if (cached) {
                syncUserState(cached);
            }

            const res = await fetch(`${API_URL}/api/auth/me`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });

            if (!res.ok) {
                if (!cached) {
                    setError(`Could not load profile (${res.status}).`);
                }
                return;
            }

            const data = await res.json().catch(() => ({}));
            const freshUser = data?.user || (data?.email ? data : null);
            if (freshUser) {
                syncUserState(freshUser);
            }
        } catch {
            if (!readCachedUser()) {
                setError("Network error while loading profile.");
            }
        } finally {
            setLoading(false);
        }
    }, [syncUserState]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setNotice("");
            setError("");

            const payload = {
                name: form.name.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                bio: form.bio.trim(),
            };

            const headers = {
                "Content-Type": "application/json",
                ...getAuthHeaders(),
            };

            let res = await fetch(`${API_URL}/api/auth/profile`, {
                method: "PATCH",
                credentials: "include",
                headers,
                body: JSON.stringify(payload),
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/api/users/me`, {
                    method: "PATCH",
                    credentials: "include",
                    headers,
                    body: JSON.stringify(payload),
                });
            }

            const data = await res.json().catch(() => ({}));
            const updatedUser = {
                ...(user || {}),
                ...(data?.user || payload),
            };
            syncUserState(updatedUser);

            if (!res.ok) {
                setNotice("Saved locally in browser (backend profile update route not found).");
            } else {
                setNotice("Profile settings updated successfully.");
            }
        } catch {
            const updatedUser = {
                ...(user || {}),
                name: form.name.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                bio: form.bio.trim(),
            };
            syncUserState(updatedUser);
            setNotice("Saved locally in browser.");
        } finally {
            setSaving(false);
        }
    };

    const role = String(user?.role || "user").toLowerCase();
    const shellRole = role === "admin" ? "admin" : role === "seller" ? "seller" : "user";
    const displayName = user?.name || (user?.email ? user.email.split("@")[0] : "Account");
    const initials = String(displayName).slice(0, 1).toUpperCase();

    return (
        <DashboardShell
            role={shellRole}
            title="Profile Settings"
            subtitle="Manage your account details, contact number, and default shipping address."
            user={user}
        >
            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
                    {notice}
                </div>
            )}

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadProfile}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-2xl font-bold text-white">
                            {initials}
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-xl font-bold text-slate-900">
                                    {loading && !user ? "Loading..." : displayName}
                                </h2>
                                <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold capitalize text-slate-700">
                                    {role}
                                </span>
                                {user?.sellerStatus && (
                                    <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold capitalize text-emerald-700 ring-1 ring-emerald-200">
                                        Seller: {user.sellerStatus}
                                    </span>
                                )}
                            </div>
                            <p className="mt-1 text-sm text-slate-500">
                                {user?.email || "No email on file"}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link
                            href="/dashboard/user/orders"
                            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            My Orders
                        </Link>
                        <Link
                            href="/wishlist"
                            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Wishlist
                        </Link>
                        {role === "seller" && (
                            <Link
                                href="/dashboard/seller"
                                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            >
                                Seller Dashboard
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                        Account Summary
                    </h3>
                    <div className="space-y-3 text-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                            <span className="text-slate-500">Email</span>
                            <span className="font-medium text-slate-900">
                                {user?.email || "—"}
                            </span>
                        </div>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                            <span className="text-slate-500">Phone</span>
                            <span className="font-medium text-slate-900">
                                {form.phone || user?.phone || "Not set"}
                            </span>
                        </div>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                            <span className="text-slate-500">Account Role</span>
                            <span className="font-semibold capitalize text-slate-900">
                                {role}
                            </span>
                        </div>
                        <div className="pt-1">
                            <span className="block text-slate-500">Default Shipping Address</span>
                            <p className="mt-1 rounded-2xl bg-slate-50 p-3 text-xs text-slate-700">
                                {form.address || user?.address || "No shipping address saved yet."}
                            </p>
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2"
                >
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Edit Profile Information
                            </h3>
                            <p className="text-xs text-slate-500">
                                Keep your delivery details accurate for faster checkout.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={loadProfile}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            Refresh
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={form.name}
                                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                placeholder="Your full name"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-slate-900 focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Phone Number
                            </label>
                            <input
                                type="text"
                                value={form.phone}
                                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                                placeholder="01XXXXXXXXX"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-slate-900 focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Default Shipping Address
                        </label>
                        <input
                            type="text"
                            value={form.address}
                            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                            placeholder="House, Road, Area, Dhaka"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-slate-900 focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Bio / Delivery Notes
                        </label>
                        <textarea
                            rows={3}
                            value={form.bio}
                            onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                            placeholder="Optional notes for deliveries or account..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-slate-900 focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </DashboardShell>
    );
}