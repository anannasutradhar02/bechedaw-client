"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function normalizeApiBase(url) {
    const trimmed = String(url || "http://localhost:8000")
        .trim()
        .replace(/\/+$/, "");
    return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

const API_BASE = normalizeApiBase(RAW_API_URL);

const NAV_LINKS = [
    { href: "/", label: "Home" },
    { href: "/listings", label: "Browse Listings" },
    { href: "/categories", label: "Categories" },
    { href: "/about", label: "About Us" },
    { href: "/contact", label: "Contact" },
];

function getDashboardRoute(user) {
    if (!user) return "/login";
    if (user.role === "admin") return "/dashboard/admin";
    if (user.role === "seller") return "/dashboard/seller";
    return "/dashboard/user";
}

function getOrdersRoute(user) {
    if (!user) return "/login";
    if (user.role === "admin") return "/dashboard/admin/orders";
    if (user.role === "seller") return "/dashboard/seller/orders";
    return "/dashboard/user/orders";
}

function getProfileRoute(user) {
    if (!user) return "/login";
    if (user.role === "admin") return "/dashboard/admin";
    if (user.role === "seller") return "/dashboard/seller/profile";
    return "/dashboard/user/profile";
}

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

function hasStoredToken() {
    if (typeof window === "undefined") return false;
    return Boolean(
        localStorage.getItem("bechedaw_token") || localStorage.getItem("token")
    );
}

function NavbarContent({ user: propUser = null, onLogout }) {
    const pathname = usePathname();
    const router = useRouter();
    const [query, setQuery] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [resolvedUser, setResolvedUser] = useState(propUser);
    const profileRef = useRef(null);

    const syncSessionUser = useCallback(async (signal) => {
        if (propUser) {
            setResolvedUser(propUser);
            return;
        }

        const cached = readCachedUser();
        const token =
            typeof window !== "undefined"
                ? localStorage.getItem("bechedaw_token") || ""
                : "";

        if (cached) {
            setResolvedUser(cached);
        }

        if (!token && !cached) {
            setResolvedUser(null);
            return;
        }

        try {
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            const res = await fetch(`${API_BASE}/auth/me`, {
                credentials: "include",
                headers,
                signal,
            });

            if (!res.ok) {
                if (res.status === 401 && typeof window !== "undefined") {
                    localStorage.removeItem("bechedaw_token");
                    localStorage.removeItem("bechedaw_user");
                    setResolvedUser(null);
                }
                return;
            }

            const data = await res.json();
            const freshUser = data?.user || data || null;
            if (freshUser?.email) {
                setResolvedUser(freshUser);
                if (typeof window !== "undefined") {
                    localStorage.setItem("bechedaw_user", JSON.stringify(freshUser));
                }
            }
        } catch (err) {
            if (err?.name === "AbortError") return;
        }
    }, [propUser]);

    useEffect(() => {
        const controller = new AbortController();
        syncSessionUser(controller.signal);
        return () => controller.abort();
    }, [pathname, syncSessionUser]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const handleAuthChange = () => {
            syncSessionUser();
        };
        window.addEventListener("storage", handleAuthChange);
        window.addEventListener("bechedaw-auth-change", handleAuthChange);
        return () => {
            window.removeEventListener("storage", handleAuthChange);
            window.removeEventListener("bechedaw-auth-change", handleAuthChange);
        };
    }, [syncSessionUser]);

    useEffect(() => {
        if (!profileOpen) return;
        const handleOutsideClick = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setProfileOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, [profileOpen]);

    const handleLogout = async () => {
        if (typeof window !== "undefined") {
            localStorage.removeItem("bechedaw_token");
            localStorage.removeItem("bechedaw_user");
            window.dispatchEvent(new Event("bechedaw-auth-change"));
        }
        setResolvedUser(null);

        try {
            await fetch(`${API_BASE}/auth/logout`, {
                method: "POST",
                credentials: "include",
            });
        } catch {
            // Ignore logout endpoint errors if absent
        }

        if (onLogout) {
            await onLogout();
        }

        router.push("/login");
        router.refresh();
    };

    const user = propUser || resolvedUser;

    const handleProtectedNavClick = (e, href) => {
        if (href !== "/categories") return false;
        if (!user && !hasStoredToken()) {
            e.preventDefault();
            setMenuOpen(false);
            router.push(`/login?callbackUrl=${encodeURIComponent(href)}`);
            return true;
        }
        return false;
    };

    const handleSearch = (e) => {
        e.preventDefault();
        const trimmed = query.trim();
        router.push(
            trimmed ? `/listings?q=${encodeURIComponent(trimmed)}` : "/listings"
        );
        setMenuOpen(false);
    };

    const dashboardHref = getDashboardRoute(user);
    const ordersHref = getOrdersRoute(user);
    const profileHref = getProfileRoute(user);
    const isAdmin = user?.role === "admin";
    const isSeller = user?.role === "seller";
    const isApprovedSeller = isSeller && user?.sellerStatus === "approved";

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-xl">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                <Link href="/" className="group flex shrink-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-700 text-sm font-extrabold text-white shadow-sm ring-1 ring-slate-900/10 transition group-hover:scale-105">
                        B
                    </span>
                    <span className="text-[17px] font-bold tracking-tight text-slate-900">
                        Bechedaw<span className="text-emerald-600">.com</span>
                    </span>
                </Link>

                <nav className="hidden items-center gap-1 rounded-2xl bg-slate-100/70 p-1 lg:flex">
                    {NAV_LINKS.map((item) => {
                        const active =
                            item.href === "/"
                                ? pathname === "/"
                                : pathname === item.href ||
                                pathname?.startsWith(`${item.href}/`);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={(e) => handleProtectedNavClick(e, item.href)}
                                className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium transition-all ${active
                                    ? "bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/80"
                                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                                    }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <form
                    onSubmit={handleSearch}
                    className="hidden max-w-[210px] flex-1 items-center md:flex"
                >
                    <div className="relative w-full">
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search..."
                            className="w-full rounded-full border border-slate-200/90 bg-slate-50/80 py-2 pl-3.5 pr-14 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                        />
                        <button
                            type="submit"
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-600"
                        >
                            Find
                        </button>
                    </div>
                </form>

                <div className="hidden items-center gap-2 md:flex">
                    {!user ? (
                        <>
                            <Link
                                href="/login"
                                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                            >
                                Login
                            </Link>
                            <Link
                                href="/register"
                                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700"
                            >
                                Register
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link
                                href={dashboardHref}
                                className="whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
                            >
                                {isAdmin ? "Admin Dashboard" : isSeller ? "Seller Hub" : "Dashboard"}
                            </Link>

                            {isSeller && (
                                <Link
                                    href="/dashboard/seller/listings/create"
                                    className="whitespace-nowrap rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                >
                                    + Listing
                                </Link>
                            )}

                            <Link
                                href="/wishlist"
                                className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
                            >
                                Wishlist
                            </Link>

                            <div ref={profileRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => setProfileOpen((prev) => !prev)}
                                    className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white py-1 pl-1 pr-3 text-left shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
                                >
                                    <img
                                        src={
                                            user.image ||
                                            "https://placehold.co/64x64/0f172a/ffffff?text=U"
                                        }
                                        alt={user.name || "User"}
                                        className="h-8 w-8 rounded-full object-cover ring-2 ring-emerald-500/20"
                                    />
                                    <span className="max-w-[90px] truncate text-sm font-semibold text-slate-800">
                                        {user.name || user.email}
                                    </span>
                                </button>

                                {profileOpen && (
                                    <div className="absolute right-0 mt-2.5 w-64 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10">
                                        <div className="mb-1 rounded-xl bg-slate-50 px-3.5 py-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {user.name || "Account"}
                                                </p>
                                                {(isAdmin || isSeller) && (
                                                    <span
                                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${isAdmin
                                                            ? "bg-slate-900 text-white"
                                                            : isApprovedSeller
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : "bg-amber-100 text-amber-700"
                                                            }`}
                                                    >
                                                        {isAdmin ? "Admin" : isApprovedSeller ? "Seller" : "Pending"}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="truncate text-xs text-slate-500">
                                                {user.email}
                                            </p>
                                        </div>
                                        <Link
                                            href={dashboardHref}
                                            onClick={() => setProfileOpen(false)}
                                            className="block rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                                        >
                                            Dashboard
                                        </Link>
                                        {isSeller && (
                                            <Link
                                                href="/dashboard/seller/listings"
                                                onClick={() => setProfileOpen(false)}
                                                className="block rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                                            >
                                                My Listings
                                            </Link>
                                        )}
                                        <Link
                                            href="/wishlist"
                                            onClick={() => setProfileOpen(false)}
                                            className="block rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                                        >
                                            Wishlist
                                        </Link>
                                        <Link
                                            href={ordersHref}
                                            onClick={() => setProfileOpen(false)}
                                            className="block rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                                        >
                                            {isSeller ? "Seller Orders" : "My Orders"}
                                        </Link>
                                        <Link
                                            href={profileHref}
                                            onClick={() => setProfileOpen(false)}
                                            className="block rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                                        >
                                            Profile Settings
                                        </Link>
                                        <div className="my-1 border-t border-slate-100" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileOpen(false);
                                                handleLogout();
                                            }}
                                            className="block w-full rounded-xl px-3.5 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                                        >
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 md:hidden"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? "Close" : "Menu"}
                </button>
            </div>

            {menuOpen && (
                <div className="space-y-3 border-t border-slate-200/80 bg-white px-4 py-4 shadow-lg md:hidden">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search products..."
                            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                        />
                        <button
                            type="submit"
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
                        >
                            Find
                        </button>
                    </form>

                    <div className="flex flex-col gap-1">
                        {NAV_LINKS.map((item) => {
                            const active =
                                item.href === "/"
                                    ? pathname === "/"
                                    : pathname === item.href ||
                                    pathname?.startsWith(`${item.href}/`);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={(e) => {
                                        if (handleProtectedNavClick(e, item.href)) return;
                                        setMenuOpen(false);
                                    }}
                                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${active
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "text-slate-700 hover:bg-slate-100"
                                        }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>

                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                        {!user ? (
                            <>
                                <Link
                                    href="/login"
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700"
                                >
                                    Login
                                </Link>
                                <Link
                                    href="/register"
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white"
                                >
                                    Register
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    href={dashboardHref}
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl bg-slate-900 px-4 py-2 text-center text-sm font-semibold text-white"
                                >
                                    {isAdmin ? "Admin Dashboard" : isSeller ? "Seller Hub" : "Dashboard"}
                                </Link>
                                {isSeller && (
                                    <>
                                        <Link
                                            href="/dashboard/seller/listings"
                                            onClick={() => setMenuOpen(false)}
                                            className="rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-700"
                                        >
                                            My Listings
                                        </Link>
                                        <Link
                                            href="/dashboard/seller/listings/create"
                                            onClick={() => setMenuOpen(false)}
                                            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-center text-sm font-semibold text-emerald-700"
                                        >
                                            + New Listing
                                        </Link>
                                    </>
                                )}
                                <Link
                                    href="/wishlist"
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-700"
                                >
                                    Wishlist
                                </Link>
                                <Link
                                    href={ordersHref}
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-700"
                                >
                                    {isSeller ? "Seller Orders" : "My Orders"}
                                </Link>
                                <Link
                                    href={profileHref}
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-700"
                                >
                                    Profile Settings
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        handleLogout();
                                    }}
                                    className="rounded-xl bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600"
                                >
                                    Logout
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}

export default function Navbar({ user = null, onLogout }) {
    return (
        <Suspense
            fallback={
                <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <Link href="/" className="flex shrink-0 items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-700 text-sm font-extrabold text-white shadow-sm ring-1 ring-slate-900/10">
                                B
                            </span>
                            <span className="text-[17px] font-bold tracking-tight text-slate-900">
                                Bechedaw<span className="text-emerald-600">.com</span>
                            </span>
                        </Link>
                    </div>
                </header>
            }
        >
            <NavbarContent user={user} onLogout={onLogout} />
        </Suspense>
    );
}