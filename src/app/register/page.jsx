"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerWithEmail, startGoogleLogin } from "@/lib/auth";

export default function RegisterPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("buyer");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await registerWithEmail({ name, email, password, role });
            router.push(role === "seller" ? "/dashboard/seller" : "/dashboard/buyer");
            router.refresh();
        } catch (err) {
            setError(err?.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="mx-auto max-w-md px-4 py-12">
            <div className="rounded-xl border bg-white p-6 shadow-sm space-y-5">
                <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Create Bechedaw Account</h1>
                    <p className="text-sm text-gray-600">
                        Join as a buyer or seller to start trading on Bechedaw.com.
                    </p>
                </div>

                {error ? (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                        {error}
                    </p>
                ) : null}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="name" className="text-sm font-medium text-gray-700">
                            Full Name
                        </label>
                        <input
                            id="name"
                            type="text"
                            required
                            autoComplete="name"
                            placeholder="Your full name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="email" className="text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="password" className="text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            minLength={6}
                            autoComplete="new-password"
                            placeholder="At least 6 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-black"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="role" className="text-sm font-medium text-gray-700">
                            Account Role
                        </label>
                        <select
                            id="role"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-black"
                        >
                            <option value="buyer">Buyer</option>
                            <option value="seller">Seller</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-black py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                    >
                        {loading ? "Creating account..." : "Register"}
                    </button>
                </form>

                <div className="relative py-1 text-center text-xs text-gray-400">
                    <span className="bg-white px-2">OR</span>
                </div>

                <button
                    type="button"
                    onClick={startGoogleLogin}
                    className="w-full rounded-lg border py-2.5 text-sm font-medium hover:bg-gray-50"
                >
                    Sign up with Google
                </button>

                <p className="text-center text-sm text-gray-600">
                    Already have an account?{" "}
                    <Link href="/login" className="font-medium text-black underline">
                        Login
                    </Link>
                </p>
            </div>
        </main>
    );
}