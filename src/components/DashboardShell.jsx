"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import RoleGuard from "@/components/RoleGuard";

const MENUS = {
    user: [
        { href: "/dashboard/user", label: "Overview" },
        { href: "/wishlist", label: "Wishlist" },
        { href: "/dashboard/user/orders", label: "My Orders" },
        { href: "/dashboard/user/reviews", label: "My Reviews" },
        { href: "/dashboard/user/become-seller", label: "Become a Seller" },
        { href: "/dashboard/user/profile", label: "Profile Settings" },
    ],
    seller: [
        { href: "/dashboard/seller", label: "Overview" },
        { href: "/wishlist", label: "Wishlist" },
        { href: "/dashboard/seller/listings", label: "My Listings" },
        { href: "/dashboard/seller/listings/create", label: "Create Listing" },
        { href: "/dashboard/seller/sales", label: "My Sales" },
        { href: "/dashboard/seller/purchases", label: "My Purchases" },
        { href: "/dashboard/seller/profile", label: "Profile Settings" },
    ],
    admin: [
        { href: "/dashboard/admin", label: "Overview" },
        { href: "/dashboard/admin/users", label: "Manage Users" },
        { href: "/dashboard/admin/sellers", label: "Manage Sellers" },
        { href: "/dashboard/admin/listings", label: "Manage Listings" },
        { href: "/dashboard/admin/categories", label: "Manage Categories" },
        { href: "/dashboard/admin/orders", label: "Manage Orders" },
        { href: "/dashboard/admin/transactions", label: "Transactions" },
        { href: "/dashboard/admin/reviews", label: "Manage Reviews" },
    ],
};

function DashboardShellContent({
    role = "user",
    requireApprovedSeller = false,
    title = "Dashboard",
    subtitle = "",
    user = null,
    children,
}) {
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const allowedRoles =
        role === "admin"
            ? ["admin"]
            : role === "seller"
                ? ["seller", "admin"]
                : ["user", "seller", "admin"];

    const items = MENUS[role] || MENUS.user;

    return (
        <RoleGuard
            allowedRoles={allowedRoles}
            requireApprovedSeller={requireApprovedSeller}
        >
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <aside className="lg:col-span-3">
                        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] lg:sticky lg:top-24">
                            <div className="flex items-center justify-between lg:hidden">
                                <div className="flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    <span className="text-sm font-semibold text-slate-900">
                                        {role.toUpperCase()} Menu
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSidebarOpen((prev) => !prev)}
                                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                                >
                                    {sidebarOpen ? "Hide" : "Menu"}
                                </button>
                            </div>

                            <div className="hidden items-center gap-3 border-b border-slate-100 pb-4 lg:flex">
                                <img
                                    src={
                                        user?.image ||
                                        "https://placehold.co/72x72/0f172a/ffffff?text=B"
                                    }
                                    alt={user?.name || "Profile"}
                                    className="h-12 w-12 rounded-2xl object-cover ring-2 ring-emerald-500/20"
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-slate-900">
                                        {user?.name || "Bechedaw Member"}
                                    </p>
                                    <span className="mt-0.5 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-emerald-700 ring-1 ring-emerald-200/70">
                                        {role}
                                    </span>
                                </div>
                            </div>

                            <nav
                                className={`mt-3 space-y-1 lg:block ${sidebarOpen ? "block" : "hidden"
                                    }`}
                            >
                                {items.map((item) => {
                                    const active = pathname === item.href;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setSidebarOpen(false)}
                                            className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${active
                                                ? "bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-emerald-200/80"
                                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                }`}
                                        >
                                            <span>{item.label}</span>
                                            {active && (
                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    </aside>

                    <section className="space-y-6 lg:col-span-9">
                        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]">
                            <div className="pointer-events-none absolute right-0 top-0 h-28 w-28 translate-x-8 -translate-y-8 rounded-full bg-emerald-500/10 blur-2xl" />
                            <div className="relative">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    {role} workspace
                                </span>
                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                                    {title}
                                </h1>
                                {subtitle && (
                                    <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
                                )}
                            </div>
                        </div>
                        {children}
                    </section>
                </div>
            </div>
        </RoleGuard>
    );
}

export default function DashboardShell(props) {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                    <div className="h-80 animate-pulse rounded-3xl border border-slate-200/80 bg-white" />
                </div>
            }
        >
            <DashboardShellContent {...props} />
        </Suspense>
    );
}