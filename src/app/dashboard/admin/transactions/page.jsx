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

export default function AdminTransactionsPage() {
    const [txns, setTxns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadTxns = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await fetch(`${API_BASE}/admin/transactions`, {
                credentials: "include",
                cache: "no-store",
                headers: {
                    ...getAuthHeaders(),
                    "Cache-Control": "no-cache",
                },
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.message || `Failed to load transactions (${res.status})`);
            }
            const list = Array.isArray(data?.transactions)
                ? data.transactions
                : Array.isArray(data)
                    ? data
                    : [];
            setTxns(list);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load transactions.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadTxns();
    }, [loadTxns]);

    const totalVolume = txns.reduce((sum, t) => {
        const status = String(t.status || "").toLowerCase();
        return status === "paid" || status === "success"
            ? sum + Number(t.amount || 0)
            : sum;
    }, 0);

    return (
        <DashboardShell
            role="admin"
            title="Transactions & Revenue"
            subtitle="Audit server-verified payment records, gateways, transaction IDs, and platform totals."
        >
            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadTxns}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Verified Volume
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-emerald-700">
                    ৳{totalVolume.toLocaleString()}
                </p>
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Txn ID</th>
                                <th className="px-5 py-3.5">Order</th>
                                <th className="px-5 py-3.5">Buyer / Seller</th>
                                <th className="px-5 py-3.5">Method</th>
                                <th className="px-5 py-3.5">Amount</th>
                                <th className="px-5 py-3.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                                        Loading transactions...
                                    </td>
                                </tr>
                            ) : txns.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                                        No payment transactions yet.
                                    </td>
                                </tr>
                            ) : (
                                txns.map((t) => {
                                    const id = t._id || t.id;
                                    return (
                                        <tr key={id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4 font-mono text-xs text-slate-700">
                                                {t.transactionId || String(id).slice(-10)}
                                            </td>
                                            <td className="px-5 py-4 font-mono text-xs text-slate-500">
                                                #{String(t.orderId || "").slice(-8)}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-700">
                                                {t.buyerName || t.buyerEmail || "Buyer"} → {t.sellerName || t.sellerEmail || "Seller"}
                                            </td>
                                            <td className="px-5 py-4 uppercase text-xs font-semibold text-slate-600">
                                                {t.method || t.gateway || "gateway"}
                                            </td>
                                            <td className="px-5 py-4 font-semibold tabular-nums">
                                                ৳{Number(t.amount || 0).toLocaleString()}
                                            </td>
                                            <td className="px-5 py-4 capitalize text-xs font-semibold text-slate-700">
                                                {t.status || "pending"}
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