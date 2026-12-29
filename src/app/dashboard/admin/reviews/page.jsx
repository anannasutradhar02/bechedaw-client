"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminReviewsPage() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState("");

    const loadReviews = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/api/admin/reviews`, {
                credentials: "include",
            });
            if (!res.ok) return;
            const data = await res.json();
            setReviews(data.reviews || data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReviews();
    }, []);

    const removeReview = async (id) => {
        try {
            setBusyId(id);
            setNotice("");
            const res = await fetch(`${API_URL}/api/admin/reviews/${id}`, {
                method: "DELETE",
                credentials: "include",
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Could not remove review.");
            setNotice("Review removed.");
            await loadReviews();
        } catch (err) {
            setNotice(err instanceof Error ? err.message : "Delete failed.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <DashboardShell
            role="admin"
            title="Manage Reviews"
            subtitle="Audit buyer feedback across the marketplace and remove abusive or fraudulent reviews."
        >
            {notice && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    {notice}
                </div>
            )}

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Listing</th>
                                <th className="px-5 py-3.5">Reviewer</th>
                                <th className="px-5 py-3.5">Rating</th>
                                <th className="px-5 py-3.5">Comment</th>
                                <th className="px-5 py-3.5 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                                        Loading reviews...
                                    </td>
                                </tr>
                            ) : reviews.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                                        No reviews found.
                                    </td>
                                </tr>
                            ) : (
                                reviews.map((rev) => {
                                    const id = rev._id || rev.id;
                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4 font-medium text-slate-900">
                                                {rev.listingTitle || "Marketplace Item"}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                {rev.reviewerName || rev.userEmail || "Buyer"}
                                            </td>
                                            <td className="px-5 py-4 font-semibold text-amber-600 tabular-nums">
                                                {rev.rating || 5} / 5
                                            </td>
                                            <td className="max-w-md px-5 py-4 text-xs text-slate-700">
                                                {rev.comment}
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <button
                                                    type="button"
                                                    disabled={busyId === id}
                                                    onClick={() => removeReview(id)}
                                                    className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                                >
                                                    Remove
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