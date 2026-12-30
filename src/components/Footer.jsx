"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "./ToastProvider";

function XLogo({ className = "h-4 w-4" }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
    );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Footer() {
    const toast = useToast();
    const [email, setEmail] = useState("");
    const [subscribed, setSubscribed] = useState(false);
    const [year, setYear] = useState(2026);

    useEffect(() => {
        setYear(new Date().getFullYear());
    }, []);

    const handleSubscribe = (e) => {
        e.preventDefault();
        const trimmed = email.trim();
        if (!EMAIL_REGEX.test(trimmed)) {
            toast.error("Please enter a valid email address.");
            return;
        }
        setSubscribed(true);
        setEmail("");
        toast.success("Subscribed to Bechedaw deal alerts.");
    };

    return (
        <footer className="relative overflow-hidden border-t border-slate-800/80 bg-slate-950 text-slate-300">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

            <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
                <div className="space-y-4">
                    <Link href="/" className="group inline-flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition group-hover:scale-105">
                            B
                        </span>
                        <span className="text-lg font-bold tracking-tight text-white">
                            Bechedaw<span className="text-emerald-400">.com</span>
                        </span>
                    </Link>
                    <p className="text-sm leading-relaxed text-slate-400">
                        Bangladesh&apos;s trusted recommerce marketplace for verified pre-owned
                        electronics, furniture, vehicles, and everyday essentials.
                    </p>
                    <div className="flex items-center gap-2.5 pt-1">
                        <a
                            href="https://x.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Bechedaw on X"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-emerald-400/50 hover:bg-emerald-500 hover:text-slate-950"
                        >
                            <XLogo />
                        </a>
                    </div>
                </div>

                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Quick Links
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm">
                        <li>
                            <Link href="/" className="text-slate-400 transition hover:text-white">
                                Home
                            </Link>
                        </li>
                        <li>
                            <Link href="/listings" className="text-slate-400 transition hover:text-white">
                                Browse Listings
                            </Link>
                        </li>
                        <li>
                            <Link href="/categories" className="text-slate-400 transition hover:text-white">
                                Categories
                            </Link>
                        </li>
                        <li>
                            <Link
                                href="/dashboard/user/become-seller"
                                className="text-slate-400 transition hover:text-emerald-400"
                            >
                                Become a Seller
                            </Link>
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Company &amp; Contact
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm">
                        <li>
                            <Link href="/about" className="text-slate-400 transition hover:text-white">
                                About Us
                            </Link>
                        </li>
                        <li>
                            <Link href="/contact" className="text-slate-400 transition hover:text-white">
                                Contact
                            </Link>
                        </li>
                        <li>
                            <Link href="/terms" className="text-slate-400 transition hover:text-white">
                                Terms &amp; Conditions
                            </Link>
                        </li>
                        <li className="pt-1 text-slate-400">support@bechedaw.com</li>
                        <li className="text-slate-400">Banani, Dhaka, Bangladesh</li>
                    </ul>
                </div>

                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Newsletter
                    </h3>
                    <p className="mt-4 text-sm text-slate-400">
                        Get alerts on verified deals and price drops.
                    </p>
                    <form onSubmit={handleSubscribe} noValidate className="mt-4 flex gap-2">
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                if (subscribed) setSubscribed(false);
                            }}
                            placeholder="you@example.com"
                            className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white/10 focus:ring-2 focus:ring-emerald-500/20"
                        />
                        <button
                            type="submit"
                            className="shrink-0 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400"
                        >
                            Join
                        </button>
                    </form>
                    {subscribed && (
                        <p
                            aria-live="polite"
                            className="mt-2.5 text-xs font-medium text-emerald-400"
                        >
                            ✓ Subscribed to verified deal alerts.
                        </p>
                    )}
                </div>
            </div>

            <div className="relative border-t border-white/10 py-5">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
                    <p>© {year} Bechedaw.com. All rights reserved.</p>
                    <p className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Verified Recommerce Marketplace
                    </p>
                </div>
            </div>
        </footer>
    );
}