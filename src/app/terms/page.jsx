import Link from "next/link";

const SECTIONS = [
    {
        title: "1. Accounts & Role Access",
        body: "Buyers can place orders immediately after registration. Seller accounts created with pending status or awaiting admin review cannot publish listings until approved.",
    },
    {
        title: "2. Listing Moderation",
        body: "All submitted listings undergo review before appearing in public search or featured sections. Prohibited, misleading, or duplicate items may be removed by administrators.",
    },
    {
        title: "3. Payments & Refunds",
        body: "Orders are confirmed only after server-side gateway verification with a recorded transaction ID. Refund requests are audited by administrators against order and delivery logs.",
    },
    {
        title: "4. Verified Reviews",
        body: "Reviews are permitted only after a paid order reaches delivered status. Abusive or fraudulent feedback may be deleted without notice.",
    },
];

export default function TermsPage() {
    return (
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm sm:p-10">
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    Legal
                </span>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    Terms &amp; Conditions
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    Effective rules governing marketplace usage, payments, moderation, and disputes on Bechedaw.com.
                </p>

                <div className="mt-8 space-y-5">
                    {SECTIONS.map((s) => (
                        <section key={s.title} className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                            <h2 className="text-base font-semibold text-slate-900">{s.title}</h2>
                            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.body}</p>
                        </section>
                    ))}
                </div>

                <div className="mt-8 flex gap-3">
                    <Link
                        href="/about"
                        className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        About Us
                    </Link>
                    <Link
                        href="/contact"
                        className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                        Contact Support
                    </Link>
                </div>
            </div>
        </div>
    );
}