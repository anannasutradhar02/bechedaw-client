"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import RoleGuard from "@/components/RoleGuard";
import ErrorBanner from "@/components/ErrorBanner";
import { TableSkeleton } from "@/components/LoadingSkeleton";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function normalizeApiBase(url) {
    const trimmed = String(url || "http://localhost:8000")
        .trim()
        .replace(/\/+$/, "");
    return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

const API_BASE = normalizeApiBase(RAW_API_URL);

function readCachedUser() {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem("bechedaw_user");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed?.user || parsed || null;
    } catch {
        return null;
    }
}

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
        { href: "/dashboard/seller/reviews", label: "Customer Reviews" },
        { href: "/dashboard/user/orders", label: "My Purchases" },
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

function isNavActive(pathname, href) {
    if (!pathname) return false;
    if (
        href === "/dashboard/user" ||
        href === "/dashboard/seller" ||
        href === "/dashboard/admin" ||
        href === "/dashboard/seller/listings"
    ) {
        return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function ConfirmActionModal({
    open,
    title = "Confirm Action",
    description = "Are you sure you want to proceed?",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    busy = false,
    onConfirm,
    onCancel,
}) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
        >
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
                <h3 className="text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                <div className="mt-5 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onCancel}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onConfirm}
                        className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                    >
                        {busy ? "Processing..." : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

export function ResponsiveTableWrap({ children, className = "" }) {
    return (
        <div
            className={`w-full overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] ${className}`}
        >
            <div className="min-w-[680px]">{children}</div>
        </div>
    );
}

function DashboardShellContent({
    role = "user",
    requireApprovedSeller = false,
    title = "Dashboard",
    subtitle = "",
    user = null,
    headerActions = null,
    loading = false,
    error = "",
    onRetry = null,
    children,
}) {
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [imgError, setImgError] = useState(false);
    const [resolvedUser, setResolvedUser] = useState(user);

    const syncUser = useCallback(
        async (signal) => {
            if (user?.name || user?.email) {
                setResolvedUser(user);
                return;
            }

            const cached = readCachedUser();
            if (cached) {
                setResolvedUser(cached);
            }

            const token =
                typeof window !== "undefined"
                    ? localStorage.getItem("bechedaw_token") || ""
                    : "";

            if (!token && !cached) return;

            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const res = await fetch(`${API_BASE}/auth/me`, {
                    credentials: "include",
                    headers,
                    signal,
                });
                if (!res.ok) return;
                const data = await res.json();
                const fresh = data?.user || data || null;
                if (fresh?.email) {
                    setResolvedUser(fresh);
                    if (typeof window !== "undefined") {
                        localStorage.setItem("bechedaw_user", JSON.stringify(fresh));
                    }
                }
            } catch (err) {
                if (err?.name === "AbortError") return;
            }
        },
        [user]
    );

    useEffect(() => {
        const controller = new AbortController();
        syncUser(controller.signal);
        return () => controller.abort();
    }, [pathname, syncUser]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const onAuthChange = () => syncUser();
        window.addEventListener("storage", onAuthChange);
        window.addEventListener("bechedaw-auth-change", onAuthChange);
        return () => {
            window.removeEventListener("storage", onAuthChange);
            window.removeEventListener("bechedaw-auth-change", onAuthChange);
        };
    }, [syncUser]);

    const activeUser = user?.name || user?.email ? user : resolvedUser;

    const allowedRoles =
        role === "admin"
            ? ["admin"]
            : role === "seller"
                ? ["seller", "admin"]
                : ["user", "seller", "admin"];

    const items = MENUS[role] || MENUS.user;
    const displayName = activeUser?.name || activeUser?.email || "Account";
    const initial = displayName.trim().charAt(0).toUpperCase() || "A";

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
                                {activeUser?.image && !imgError ? (
                                    <img
                                        src={activeUser.image}
                                        alt={displayName}
                                        onError={() => setImgError(true)}
                                        className="h-12 w-12 rounded-2xl object-cover ring-2 ring-emerald-500/20"
                                    />
                                ) : (
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-base font-bold text-white ring-2 ring-emerald-500/20">
                                        {initial}
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-slate-900">
                                        {displayName}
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
                                    const active = isNavActive(pathname, item.href);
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

                    <section className="min-w-0 space-y-6 lg:col-span-9">
                        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]">
                            <div className="pointer-events-none absolute right-0 top-0 h-28 w-28 translate-x-8 -translate-y-8 rounded-full bg-emerald-500/10 blur-2xl" />
                            <div className="relative flex flex-wrap items-center justify-between gap-4">
                                <div>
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
                                {headerActions ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                        {headerActions}
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        {error && <ErrorBanner message={error} onRetry={onRetry} />}

                        {loading ? (
                            <div className="rounded-3xl border border-slate-200/80 bg-white">
                                <TableSkeleton rows={6} cols={4} />
                            </div>
                        ) : (
                            children
                        )}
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