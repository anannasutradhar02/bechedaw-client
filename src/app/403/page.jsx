import Link from "next/link";

export default function UnauthorizedPage() {
    return (
        <div className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-16 text-center">
            <div className="w-full rounded-3xl border border-rose-200 bg-white p-8 shadow-sm">
                <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                    403 Forbidden
                </span>
                <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                    Unauthorized Access
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    You don&apos;t have the required role or approval status to open this
                    page.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                    <Link
                        href="/"
                        className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                        Go Home
                    </Link>
                    <Link
                        href="/login"
                        className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Switch Account
                    </Link>
                </div>
            </div>
        </div>
    );
}