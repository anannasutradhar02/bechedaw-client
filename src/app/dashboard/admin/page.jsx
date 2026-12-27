"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminDashboardPage() {
    const [overview, setOverview] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState(null);

    const loadData = async () => {
        try {
            setLoading(true);
            setError("");

            const [overviewRes, usersRes] = await Promise.all([
                fetch(`${API_URL}/api/analytics/admin-overview`, {
                    credentials: "include",
                }),
                fetch(`${API_URL}/api/users`, {
                    credentials: "include",
                }),
            ]);

            if (!overviewRes.ok || !usersRes.ok) {
                throw new Error(
                    "Failed to load admin dashboard data. Make sure you are signed in as an admin."
                );
            }

            const overviewData = await overviewRes.json();
            const usersData = await usersRes.json();

            setOverview(overviewData);
            setUsers(usersData.users || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleSellerStatus = async (userId, sellerStatus) => {
        try {
            setUpdatingId(userId);
            const res = await fetch(`${API_URL}/api/users/${userId}/seller-status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ sellerStatus }),
            });

            if (!res.ok) throw new Error("Failed to update seller status");
            await loadData();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Update failed");
        } finally {
            setUpdatingId(null);
        }
    };

    const handleToggleBan = async (userId, currentBanned) => {
        try {
            setUpdatingId(userId);
            const res = await fetch(`${API_URL}/api/users/${userId}/ban`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ isBanned: !currentBanned }),
            });

            if (!res.ok) throw new Error("Failed to update ban status");
            await loadData();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Update failed");
        } finally {
            setUpdatingId(null);
        }
    };

    if (loading) {
        return (
            <div className="p-8 text-center text-gray-500">
                Loading admin dashboard...
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-4xl mx-auto p-6">
                <div className="alert alert-error">
                    <span>{error}</span>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8">
            <div>
                <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Marketplace analytics, seller approvals, and user management
                </p>
            </div>

            {overview && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div className="stat bg-base-100 border rounded-xl shadow-sm p-4">
                        <div className="stat-title text-xs">Total Users</div>
                        <div className="stat-value text-2xl">{overview.totalUsers}</div>
                    </div>
                    <div className="stat bg-base-100 border rounded-xl shadow-sm p-4">
                        <div className="stat-title text-xs">Sellers</div>
                        <div className="stat-value text-2xl">{overview.totalSellers}</div>
                    </div>
                    <div className="stat bg-base-100 border rounded-xl shadow-sm p-4">
                        <div className="stat-title text-xs">Pending Sellers</div>
                        <div className="stat-value text-2xl text-warning">
                            {overview.pendingSellerRequests}
                        </div>
                    </div>
                    <div className="stat bg-base-100 border rounded-xl shadow-sm p-4">
                        <div className="stat-title text-xs">Total Listings</div>
                        <div className="stat-value text-2xl">{overview.totalListings}</div>
                    </div>
                    <div className="stat bg-base-100 border rounded-xl shadow-sm p-4">
                        <div className="stat-title text-xs">Total Orders</div>
                        <div className="stat-value text-2xl">{overview.totalOrders}</div>
                    </div>
                    <div className="stat bg-base-100 border rounded-xl shadow-sm p-4">
                        <div className="stat-title text-xs">Revenue</div>
                        <div className="stat-value text-2xl text-success">
                            ৳{overview.totalRevenue.toLocaleString()}
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-base-100 border rounded-xl shadow-sm overflow-x-auto">
                <div className="p-4 border-b">
                    <h2 className="text-xl font-semibold">Users & Seller Requests</h2>
                </div>

                <table className="table w-full">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Seller Status</th>
                            <th>Account</th>
                            <th className="text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user._id}>
                                <td className="font-medium">{user.name || "—"}</td>
                                <td>{user.email}</td>
                                <td>
                                    <span className="badge badge-outline capitalize">
                                        {user.role}
                                    </span>
                                </td>
                                <td>
                                    <span
                                        className={`badge capitalize ${user.sellerStatus === "approved"
                                                ? "badge-success"
                                                : user.sellerStatus === "pending"
                                                    ? "badge-warning"
                                                    : user.sellerStatus === "rejected"
                                                        ? "badge-error"
                                                        : "badge-ghost"
                                            }`}
                                    >
                                        {user.sellerStatus || "none"}
                                    </span>
                                </td>
                                <td>
                                    <span
                                        className={`badge ${user.isBanned ? "badge-error" : "badge-success"
                                            }`}
                                    >
                                        {user.isBanned ? "Banned" : "Active"}
                                    </span>
                                </td>
                                <td className="text-right space-x-2">
                                    {user.sellerStatus === "pending" && (
                                        <>
                                            <button
                                                disabled={updatingId === user._id}
                                                onClick={() => handleSellerStatus(user._id, "approved")}
                                                className="btn btn-xs btn-success"
                                            >
                                                Approve
                                            </button>
                                            <button
                                                disabled={updatingId === user._id}
                                                onClick={() => handleSellerStatus(user._id, "rejected")}
                                                className="btn btn-xs btn-warning"
                                            >
                                                Reject
                                            </button>
                                        </>
                                    )}
                                    {user.role !== "admin" && (
                                        <button
                                            disabled={updatingId === user._id}
                                            onClick={() =>
                                                handleToggleBan(user._id, Boolean(user.isBanned))
                                            }
                                            className={`btn btn-xs ${user.isBanned ? "btn-info" : "btn-error btn-outline"
                                                }`}
                                        >
                                            {user.isBanned ? "Unban" : "Ban"}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {users.length === 0 && (
                            <tr>
                                <td colSpan={6} className="text-center text-gray-500 py-6">
                                    No users found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}