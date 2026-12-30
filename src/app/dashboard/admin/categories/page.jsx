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

export default function AdminCategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        name: "",
        description: "",
        image: "",
        isActive: true,
    });

    const loadCategories = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await fetch(`${API_BASE}/categories`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load categories (${res.status})`);
            }
            const list = Array.isArray(data?.categories)
                ? data.categories
                : Array.isArray(data)
                    ? data
                    : [];
            setCategories(list);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load categories.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    const handleCreate = async (e) => {
        e.preventDefault();
        setError("");
        setNotice("");
        try {
            setSaving(true);
            const res = await fetch(`${API_BASE}/admin/categories`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                credentials: "include",
                body: JSON.stringify(form),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Could not create category.");
            setForm({ name: "", description: "", image: "", isActive: true });
            setNotice("Category added.");
            await loadCategories();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Create failed.");
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (cat) => {
        const id = cat._id || cat.id;
        setError("");
        setNotice("");
        try {
            const res = await fetch(`${API_BASE}/admin/categories/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                credentials: "include",
                body: JSON.stringify({ isActive: !cat.isActive }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Could not update category.");
            setNotice("Category status updated.");
            await loadCategories();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed.");
        }
    };

    const deleteCategory = async (cat) => {
        const id = cat._id || cat.id;
        setError("");
        setNotice("");
        try {
            const res = await fetch(`${API_BASE}/admin/categories/${id}`, {
                method: "DELETE",
                credentials: "include",
                headers: getAuthHeaders(),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.message || "Cannot delete category with attached listings.");
            }
            setNotice("Category deleted.");
            await loadCategories();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Delete failed.");
        }
    };

    return (
        <DashboardShell
            role="admin"
            title="Manage Categories"
            subtitle="Full CRUD for marketplace categories. Categories with listings cannot be deleted."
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

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                    onSubmit={handleCreate}
                    className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5"
                >
                    <h2 className="text-base font-semibold text-slate-900">New Category</h2>
                    <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Name (e.g. Home Appliances)"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                    />
                    <textarea
                        rows={3}
                        value={form.description}
                        onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Short description"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                    />
                    <input
                        type="url"
                        value={form.image}
                        onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                        placeholder="Image URL (optional)"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
                    />
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                            type="checkbox"
                            checked={form.isActive}
                            onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                        />
                        Active category
                    </label>
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full rounded-2xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                        {saving ? "Saving..." : "Add Category"}
                    </button>
                </form>

                <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7">
                    <h2 className="text-base font-semibold text-slate-900">Categories</h2>
                    {loading ? (
                        <p className="text-sm text-slate-400">Loading...</p>
                    ) : categories.length === 0 ? (
                        <p className="text-sm text-slate-500">No categories yet.</p>
                    ) : (
                        categories.map((cat) => {
                            const id = cat._id || cat.id;
                            const listingsCount = Number(cat.listingsCount || 0);
                            return (
                                <div
                                    key={id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4"
                                >
                                    <div>
                                        <p className="font-semibold text-slate-900">{cat.name}</p>
                                        <p className="text-xs text-slate-500">
                                            {cat.isActive ? "Active" : "Inactive"} • {listingsCount} listings
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => toggleActive(cat)}
                                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                            {cat.isActive ? "Disable" : "Enable"}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={listingsCount > 0}
                                            onClick={() => deleteCategory(cat)}
                                            className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </DashboardShell>
    );
}