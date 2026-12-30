"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
    ? String(RAW_API_URL).replace(/\/+$/, "")
    : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;

const REGISTER_IMAGE =
    "https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?auto=format&fit=crop&w=1200&q=85";

const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

export default function RegisterPage() {
    const router = useRouter();
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        image: "",
        accountType: "buyer", // "buyer" | "seller"
        shopName: "",
        phone: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const handleGoogleSignup = () => {
        const intent = form.accountType === "seller" ? "?intent=seller" : "";
        window.location.href = `${API_BASE}/auth/google${intent}`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setNotice("");

        if (!PASSWORD_POLICY_REGEX.test(form.password)) {
            setError(
                "Password must be at least 6 characters and contain at least one uppercase and one lowercase letter."
            );
            return;
        }

        setLoading(true);

        const wantsSeller = form.accountType === "seller";
        const payload = {
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            image: form.image.trim(),
            role: wantsSeller ? "seller" : "user",
            accountType: wantsSeller ? "seller" : "user",
            sellerStatus: wantsSeller ? "pending" : "none",
            ...(wantsSeller
                ? {
                    shopName: form.shopName.trim(),
                    phone: form.phone.trim(),
                }
                : {}),
        };

        try {
            const res = await fetch(`${API_BASE}/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(payload),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || "Registration failed");

            if (wantsSeller) {
                setNotice(
                    "Seller account created with pending status. Please log in; admin approval is required before creating listings."
                );
                setTimeout(() => router.push("/login?seller=pending"), 1200);
            } else {
                setNotice("Account created successfully! Redirecting to login...");
                setTimeout(() => router.push("/login"), 800);
            }
        } catch (err) {
            setError(err.message || "Could not create account");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-2xl lg:grid-cols-12">
                <div className="relative hidden flex-col justify-between bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 p-10 text-white lg:col-span-6 lg:flex">
                    <img
                        src={REGISTER_IMAGE}
                        alt="Join Bechedaw community"
                        className="absolute inset-0 h-full w-full object-cover opacity-35"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-emerald-950/60 to-transparent" />

                    <div className="relative flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-sm font-extrabold text-slate-950">
                            B
                        </span>
                        <span className="text-lg font-bold">Bechedaw.com</span>
                    </div>

                    <div className="relative space-y-3">
                        <span className="inline-flex rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                            Start in 60 Seconds
                        </span>
                        <h2 className="text-3xl font-extrabold leading-tight">
                            Buy smarter or turn pre-owned gear into cash.
                        </h2>
                        <p className="text-sm text-slate-300">
                            Register as a buyer or apply as a seller—verified sellers go
                            through admin review before publishing listings.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                        Create Account
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Already have an account?{" "}
                        <Link
                            href="/login"
                            className="font-semibold text-emerald-600 hover:underline"
                        >
                            Sign in
                        </Link>
                    </p>

                    {error && (
                        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                            {error}
                        </div>
                    )}

                    {notice && (
                        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                            {notice}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={handleGoogleSignup}
                        className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/50"
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                                fill="#4285F4"
                                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
                            />
                            <path
                                fill="#34A853"
                                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.26v3.1C3.23 21.3 7.31 24 12 24z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M5.28 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.62H1.26A11.97 11.97 0 0 0 0 12c0 1.93.46 3.75 1.26 5.38l4.02-3.1z"
                            />
                            <path
                                fill="#EA4335"
                                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.7 1.26 6.62l4.02 3.1c.95-2.85 3.6-4.97 6.72-4.97z"
                            />
                        </svg>
                        Continue with Google
                    </button>

                    <div className="relative my-5 flex items-center">
                        <div className="flex-grow border-t border-slate-200" />
                        <span className="mx-3 text-xs font-medium text-slate-400">or</span>
                        <div className="flex-grow border-t border-slate-200" />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5">
                            <button
                                type="button"
                                onClick={() =>
                                    setForm((prev) => ({ ...prev, accountType: "buyer" }))
                                }
                                className={`rounded-xl py-2.5 text-xs font-bold transition ${form.accountType === "buyer"
                                        ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                                        : "text-slate-600 hover:text-slate-900"
                                    }`}
                            >
                                Buy Pre-Owned
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setForm((prev) => ({ ...prev, accountType: "seller" }))
                                }
                                className={`rounded-xl py-2.5 text-xs font-bold transition ${form.accountType === "seller"
                                        ? "bg-emerald-600 text-white shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                    }`}
                            >
                                I want to Sell
                            </button>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                Full Name
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Your full name"
                                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                placeholder="you@example.com"
                                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                Profile Image URL <span className="text-slate-400">(optional)</span>
                            </label>
                            <input
                                type="url"
                                value={form.image}
                                onChange={(e) => setForm({ ...form, image: e.target.value })}
                                placeholder="https://example.com/avatar.jpg"
                                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </div>

                        {form.accountType === "seller" && (
                            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Shop / Store Name
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.shopName}
                                        onChange={(e) =>
                                            setForm({ ...form, shopName: e.target.value })
                                        }
                                        placeholder="e.g. Dhaka Gear Hub"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        value={form.phone}
                                        onChange={(e) =>
                                            setForm({ ...form, phone: e.target.value })
                                        }
                                        placeholder="01XXXXXXXXX"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                                    />
                                </div>
                                <p className="text-[11px] text-emerald-800 sm:col-span-2">
                                    Account will start as <strong>Seller (pending)</strong> until
                                    admin approval.
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                Password
                            </label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                placeholder="Min 6 chars, uppercase & lowercase"
                                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60"
                        >
                            {loading
                                ? "Creating account..."
                                : form.accountType === "seller"
                                    ? "Apply as Seller →"
                                    : "Create Account →"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}