import Link from "next/link";

export default function UnauthorizedPage() {
    return (
        <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
            <p className="rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-rose-700">
                403 • Unauthorized
            </p>
            <h1 className="mt-4 text-3xl font-bold text-slate-900">
                এই পেজ বা অ্যাকশনের অনুমতি নেই
            </h1>
            <p className="mt-2 text-sm text-slate-600">
                আপনার বর্তমান রোল বা সেশন দিয়ে এই ড্যাশবোর্ড দেখা যাবে না। সঠিক অ্যাকাউন্টে লগইন করুন।
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                    href="/"
                    className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                    Return to Homepage
                </Link>
                <Link
                    href="/login"
                    className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    Sign In Again
                </Link>
            </div>
        </main>
    );
}