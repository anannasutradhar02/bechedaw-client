"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
    { href: "/listings", label: "Marketplace" },
    { href: "/orders", label: "My Orders" },
    { href: "/dashboard/seller", label: "Seller Studio" },
    { href: "/dashboard/admin", label: "Admin" },
];

export default function Navbar() {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-xs">
                            B
                        </span>
                        <div className="leading-tight">
                            <span className="block text-base font-bold tracking-tight text-slate-900">
                                Bechedaw
                            </span>
                            <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">
                                Recommerce
                            </span>
                        </div>
                    </Link>

                    <nav className="hidden items-center gap-1 md:flex">
                        {NAV_ITEMS.map((item) => {
                            const active =
                                pathname === item.href || pathname?.startsWith(`${item.href}/`);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${active
                                            ? "bg-slate-900 text-white shadow-xs"
                                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                        }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="hidden items-center gap-3 md:flex">
                    <Link
                        href="/listings/create"
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                    >
                        + Sell Item
                    </Link>
                </div>

                <button
                    type="button"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 md:hidden"
                    aria-expanded={mobileOpen}
                    aria-label="Toggle navigation menu"
                >
                    {mobileOpen ? "Close" : "Menu"}
                </button>
            </div>

            {mobileOpen && (
                <div className="border-t border-slate-200/80 bg-white px-4 py-3 md:hidden">
                    <nav className="flex flex-col gap-1">
                        {NAV_ITEMS.map((item) => {
                            const active =
                                pathname === item.href || pathname?.startsWith(`${item.href}/`);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${active
                                            ? "bg-slate-900 text-white"
                                            : "text-slate-600 hover:bg-slate-100"
                                        }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                        <Link
                            href="/listings/create"
                            onClick={() => setMobileOpen(false)}
                            className="mt-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-center text-sm font-semibold text-white"
                        >
                            + Sell Item
                        </Link>
                    </nav>
                </div>
            )}
        </header>
    );
}