// src/components/Navbar.jsx
"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function Navbar() {
    const { data: session, isPending } = authClient.useSession();

    const handleGoogleSignIn = async () => {
        await authClient.signIn.social({
            provider: "google",
            callbackURL: "/",
        });
    };

    const handleSignOut = async () => {
        await authClient.signOut({
            fetchOptions: {
                onSuccess: () => {
                    window.location.href = "/";
                },
            },
        });
    };

    return (
        <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                <div className="flex items-center gap-6">
                    <Link
                        href="/"
                        className="text-xl font-bold tracking-tight text-slate-900"
                    >
                        Bechedaw
                    </Link>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                    {isPending ? (
                        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
                    ) : session?.user ? (
                        <>
                            <span className="hidden text-sm font-medium text-slate-700 sm:inline">
                                {session.user.name || session.user.email}
                            </span>
                            <button
                                type="button"
                                onClick={handleSignOut}
                                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
                            >
                                Sign out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
                            >
                                Sign in
                            </Link>
                            <Link
                                href="/register"
                                className="rounded-lg border border-slate-900 px-3.5 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-100"
                            >
                                Register
                            </Link>
                            <button
                                type="button"
                                onClick={handleGoogleSignIn}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
                            >
                                Continue with Google
                            </button>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}