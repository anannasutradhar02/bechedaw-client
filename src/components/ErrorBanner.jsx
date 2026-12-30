"use client";

import Link from "next/link";

export default function ErrorBanner({ message, onRetry }) {
    if (!message) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{message}</span>
            <div className="flex items-center gap-2">
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                        Retry
                    </button>
                )}
                <Link
                    href="/"
                    className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                    Home
                </Link>
            </div>
        </div>
    );
}