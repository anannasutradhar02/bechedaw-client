"use client";

import { useEffect, useState } from "react";
import { uploadImageToImgBB } from "@/lib/imagebb";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function toArray(value, keys = []) {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
        for (const key of keys) {
            if (Array.isArray(value[key])) return value[key];
        }
        if (Array.isArray(value.data)) return value.data;
    }
    return [];
}

export default function AccountPanel({ mode = "user", initialUser = null }) {
    const [tab, setTab] = useState("profile");
    const [profile, setProfile] = useState({
        name: initialUser?.name || "",
        phone: initialUser?.phone || "",
        address: initialUser?.address || "",
        image: initialUser?.image || "",
    });
    const [reviews, setReviews] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (initialUser) {
            setProfile({
                name: initialUser.name || "",
                phone: initialUser.phone || "",
                address: initialUser.address || "",
                image: initialUser.image || "",
            });
        }
    }, [initialUser]);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const headers = getAuthHeaders();
                const requests = [
                    fetch(`${API_URL}/api/auth/me`, {
                        credentials: "include",
                        cache: "no-store",
                        headers,
                    }),
                    fetch(`${API_URL}/api/reviews/me`, {
                        credentials: "include",
                        cache: "no-store",
                        headers,
                    }),
                ];
                if (mode === "seller") {
                    requests.push(
                        fetch(`${API_URL}/api/orders/me`, {
                            credentials: "include",
                            cache: "no-store",
                            headers,
                        })
                    );
                }

                const responses = await Promise.all(requests);
                const meJson = responses[0]?.ok ? await responses[0].json() : {};
                const revJson = responses[1]?.ok ? await responses[1].json() : {};
                const purJson =
                    mode === "seller" && responses[2]?.ok
                        ? await responses[2].json()
                        : {};

                if (!active) return;
                const u = meJson.user || meJson;
                if (u?.name) {
                    setProfile({
                        name: u.name || "",
                        phone: u.phone || "",
                        address: u.address || "",
                        image: u.image || "",
                    });
                }
                setReviews(toArray(revJson, ["reviews", "items"]));
                setPurchases(toArray(purJson, ["orders", "items"]));
            } catch {
                // Keep current state on transient network failure
            }
        })();

        return () => {
            active = false;
        };
    }, [mode]);

    const handleAvatarUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setNotice("");
        setError("");
        try {
            setUploadingAvatar(true);
            const uploaded = await uploadImageToImgBB(file);
            setProfile((p) => ({ ...p, image: uploaded.url }));
            setNotice("Avatar uploaded to ImgBB. Click Save Profile to apply.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Avatar upload failed.");
        } finally {
            setUploadingAvatar(false);
            e.target.value = "";
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setNotice("");
        setError("");
        if (uploadingAvatar) {
            setError("Please wait for the avatar upload to finish.");
            return;
        }
        try {
            setSaving(true);
            const res = await fetch(`${API_URL}/api/users/me`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                credentials: "include",
                body: JSON.stringify(profile),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Could not update profile.");

            if (typeof window !== "undefined") {
                try {
                    const prevRaw = localStorage.getItem("bechedaw_user");
                    const prevObj = prevRaw ? JSON.parse(prevRaw) : {};
                    const prevUser = prevObj?.user || prevObj || {};
                    const nextUser = data?.user || { ...prevUser, ...profile };
                    localStorage.setItem("bechedaw_user", JSON.stringify(nextUser));
                } catch {
                    // Ignore cache write errors
                }
            }
            setNotice("Profile updated.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
                {[
                    { id: "profile", label: "Profile Settings" },
                    { id: "reviews", label: `My Reviews (${reviews.length})` },
                    ...(mode === "seller"
                        ? [{ id: "purchases", label: `My Purchases (${purchases.length})` }]
                        : []),
                ].map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${tab === t.id
                                ? "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
                    {notice}
                </div>
            )}
            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
                    {error}
                </div>
            )}

            {tab === "profile" && (
                <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Name
                        </label>
                        <input
                            type="text"
                            required
                            value={profile.name}
                            onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Phone
                        </label>
                        <input
                            type="tel"
                            value={profile.phone}
                            onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Address
                        </label>
                        <input
                            type="text"
                            value={profile.address}
                            onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Avatar (ImgBB Upload or URL)
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingAvatar || saving}
                            onChange={handleAvatarUpload}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-100 file:px-3.5 file:py-2 file:font-semibold file:text-slate-800 hover:file:bg-slate-200"
                        />
                        <input
                            type="url"
                            value={profile.image}
                            onChange={(e) => setProfile((p) => ({ ...p, image: e.target.value }))}
                            placeholder="https://i.ibb.co/..."
                            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                        />
                        {uploadingAvatar && (
                            <p className="text-xs text-slate-500">Uploading avatar...</p>
                        )}
                        {profile.image && (
                            <img
                                src={profile.image}
                                alt="Avatar preview"
                                className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                            />
                        )}
                    </div>
                    <div className="sm:col-span-2">
                        <button
                            type="submit"
                            disabled={saving || uploadingAvatar}
                            className="rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save Profile"}
                        </button>
                    </div>
                </form>
            )}

            {tab === "reviews" && (
                <div className="space-y-3">
                    {reviews.length === 0 ? (
                        <p className="text-sm text-slate-500">No reviews submitted yet.</p>
                    ) : (
                        reviews.map((rev, i) => (
                            <div key={rev._id || rev.id || i} className="rounded-2xl border border-slate-100 p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold text-slate-900">
                                        {rev.listingTitle || "Verified Purchase"}
                                    </span>
                                    <span className="text-xs font-semibold text-amber-600">
                                        {rev.rating || 5} / 5
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-600">{rev.comment}</p>
                            </div>
                        ))
                    )}
                </div>
            )}

            {tab === "purchases" && (
                <div className="space-y-3">
                    {purchases.length === 0 ? (
                        <p className="text-sm text-slate-500">No personal purchases yet.</p>
                    ) : (
                        purchases.map((ord) => {
                            const id = ord._id || ord.id;
                            return (
                                <div
                                    key={id}
                                    className="flex items-center justify-between rounded-2xl border border-slate-100 p-4 text-sm"
                                >
                                    <div>
                                        <p className="font-medium text-slate-900">
                                            {ord.listingTitle || `Order #${String(id).slice(-6)}`}
                                        </p>
                                        <p className="text-xs capitalize text-slate-500">
                                            {ord.paymentStatus || "unpaid"} • {ord.status || "pending"}
                                        </p>
                                    </div>
                                    <span className="font-bold tabular-nums">
                                        ৳{Number(ord.amount || ord.total || 0).toLocaleString()}
                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
}