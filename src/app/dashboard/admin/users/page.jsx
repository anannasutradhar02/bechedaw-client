"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminUsersPage() {
    const [users, setUsers] = useState([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");

    const loadUsers = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/api/admin/users`, {
                credentials: "include",
            });
            if (!res.ok) return;
            const data = await res.json();
            setUsers(data.users || data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const mutateUser = async (id, action) => {
        try {
            setBusyId(id);
            setNotice("");
            const res = await fetch(`${API_URL}/api/admin/users/${id}/${action}`, {
                method: "PATCH",
                credentials: "include",
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Action failed.");
            setNotice(`User ${action} updated.`);
            await loadUsers();
        } catch (err) {
            setNotice(err instanceof Error ? err.message : "Action failed.");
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
            subtitle="Search accounts, ban or unban users, and promote buyers to seller."
        >
            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    {notice}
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
                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">{u.name || "User"}</p>
                                                <p className="text-xs text-slate-500">{u.email}</p>
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">{u.role || "user"}</td>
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
                                                {u.role === "user" && (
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
        </DashboardShell>
    );
}