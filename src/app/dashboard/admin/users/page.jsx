"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
    ? String(RAW_API_URL).replace(/\/+$/, "")
    : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;

function getAuthHeaders() {
    if (typeof window === "undefined") return {};
    const token =
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        "";
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function AdminUsersPage() {
    const [users, setUsers] = useState([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [userOrders, setUserOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);

    const loadUsers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const headers = {
                ...getAuthHeaders(),
                "Cache-Control": "no-cache",
            };
            let res = await fetch(`${API_BASE}/admin/users`, {
                credentials: "include",
                cache: "no-store",
                headers,
            });
            if (res.status === 404) {
                res = await fetch(`${API_BASE}/users`, {
                    credentials: "include",
                    cache: "no-store",
                    headers,
                });
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load users (${res.status})`);
            }
            setUsers(data.users || data.data || (Array.isArray(data) ? data : []));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load users.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const openUserDetails = async (u) => {
        setSelectedUser(u);
        setUserOrders([]);
        setLoadingOrders(true);
        try {
            const id = u._id || u.id;
            const email = encodeURIComponent(u.email || "");
            const headers = getAuthHeaders();
            const res = await fetch(
                `${API_BASE}/admin/orders?userId=${encodeURIComponent(id)}&email=${email}`,
                { credentials: "include", cache: "no-store", headers }
            );
            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                const all = data.orders || data.data || (Array.isArray(data) ? data : []);
                const matched = all.filter((o) => {
                    const buyerId = String(o.buyerId || o.userId || "");
                    const buyerEmail = String(o.buyerEmail || o.email || "").toLowerCase();
                    return (id && buyerId === String(id)) || (u.email && buyerEmail === String(u.email).toLowerCase());
                });
                setUserOrders(matched);
            }
        } catch {
            setUserOrders([]);
        } finally {
            setLoadingOrders(false);
        }
    };

    const mutateUser = async (id, action) => {
        try {
            setBusyId(id);
            setNotice("");
            setError("");
            const headers = {
                "Content-Type": "application/json",
                ...getAuthHeaders(),
            };

            let res = await fetch(`${API_BASE}/admin/users/${id}/${action}`, {
                method: "PATCH",
                credentials: "include",
                headers,
            });

            if (res.status === 404 && action === "promote-seller") {
                res = await fetch(`${API_BASE}/users/${id}/role`, {
                    method: "PATCH",
                    credentials: "include",
                    headers,
                    body: JSON.stringify({ role: "seller", sellerStatus: "approved" }),
                });
            }

            if (res.status === 404 && (action === "ban" || action === "unban")) {
                res = await fetch(`${API_BASE}/users/${id}/ban`, {
                    method: "PATCH",
                    credentials: "include",
                    headers,
                    body: JSON.stringify({ isBanned: action === "ban" }),
                });
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Action failed.");
            setNotice(
                action === "promote-seller"
                    ? "User promoted to seller."
                    : `User ${action} updated.`
            );
            await loadUsers();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Action failed.");
        } finally {
            setBusyId(null);
        }
    };

    const filtered = users.filter((u) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
            String(u.name || "").toLowerCase().includes(q) ||
            String(u.email || "").toLowerCase().includes(q)
        );
    });

    return (
        <DashboardShell
            role="admin"
            title="Manage Users"
            subtitle="Search accounts, inspect orders, ban or unban users, and promote buyers to seller."
        >
            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    {notice}
                </div>
            )}
            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    {error}
                </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full max-w-md rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-slate-400 focus:bg-white"
                />
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">User</th>
                                <th className="px-5 py-3.5">Role</th>
                                <th className="px-5 py-3.5">Orders</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                                        Loading users...
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                                        No users found.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((u) => {
                                    const id = u._id || u.id;
                                    const role = String(u.role || "user").toLowerCase();
                                    const canPromote = role === "user" || role === "buyer";
                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">{u.name || "User"}</p>
                                                <p className="text-xs text-slate-500">{u.email}</p>
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">{role}</td>
                                            <td className="px-5 py-4 tabular-nums text-slate-600">
                                                {u.ordersCount || 0}
                                            </td>
                                            <td className="px-5 py-4 text-xs font-semibold">
                                                {u.isBanned ? (
                                                    <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">
                                                        Banned
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                                                        Active
                                                    </span>
                                                )}
                                            </td>
                                            <td className="space-x-2 px-5 py-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => openUserDetails(u)}
                                                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Details
                                                </button>
                                                {canPromote && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === id}
                                                        onClick={() => mutateUser(id, "promote-seller")}
                                                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                                    >
                                                        Promote Seller
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={busyId === id}
                                                    onClick={() => mutateUser(id, u.isBanned ? "unban" : "ban")}
                                                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${u.isBanned
                                                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                                            : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                                        }`}
                                                >
                                                    {u.isBanned ? "Unban" : "Ban"}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedUser && (
                <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                {selectedUser.name || "User"} — Details &amp; Orders
                            </h2>
                            <p className="text-xs text-slate-500">
                                {selectedUser.email} • Role: {selectedUser.role || "user"} • Seller Status:{" "}
                                {selectedUser.sellerStatus || "none"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedUser(null)}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Close
                        </button>
                    </div>
                    <div className="mt-4 space-y-2.5">
                        {loadingOrders ? (
                            <p className="text-sm text-slate-400">Loading orders...</p>
                        ) : userOrders.length === 0 ? (
                            <p className="text-sm text-slate-500">No orders found for this user.</p>
                        ) : (
                            userOrders.map((o) => (
                                <div
                                    key={o._id || o.id}
                                    className="flex items-center justify-between rounded-2xl border border-slate-100 px-4 py-3 text-sm"
                                >
                                    <div>
                                        <p className="font-medium text-slate-900">
                                            {o.listingTitle || `Order #${String(o._id || o.id).slice(-6)}`}
                                        </p>
                                        <p className="text-xs capitalize text-slate-500">
                                            {o.paymentStatus || "unpaid"} • {o.status || "pending"}
                                        </p>
                                    </div>
                                    <span className="font-bold tabular-nums text-slate-900">
                                        ৳{Number(o.amount ?? o.totalPrice ?? o.total ?? 0).toLocaleString()}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </DashboardShell>
    );
}