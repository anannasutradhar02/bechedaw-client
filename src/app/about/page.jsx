"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const ABOUT_HERO_IMAGE =
    "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85";

const STATS = [
    { label: "Verified Sellers", value: "2,400+", accent: "from-emerald-500 to-teal-500" },
    { label: "Approved Listings", value: "18,500+", accent: "from-cyan-500 to-emerald-500" },
    { label: "Cities Covered", value: "64", accent: "from-amber-500 to-orange-500" },
    { label: "Avg. Rating", value: "4.9/5", accent: "from-indigo-500 to-emerald-500" },
];

const PILLARS = [
    {
        title: "Trust Before Trade",
        desc: "Every seller application and listing goes through moderation so buyers never face ghost posts.",
        badge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    },
    {
        title: "Circular Value",
        desc: "Extending the lifespan of electronics, furniture, and vehicles across Bangladesh.",
        badge: "bg-teal-500/15 text-teal-300 border-teal-400/30",
    },
    {
        title: "Transparent Checkout",
        desc: "Unique transaction IDs, verified callbacks, and reviews unlocked only after delivery.",
        badge: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    },
];

export default function AboutPage() {
    return (
        <div className="bg-slate-50 text-slate-900">
            {/* Hero Banner with Image & Gradient */}
            <section className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="relative overflow-hidden rounded-[2rem] bg-slate-950 text-white shadow-2xl shadow-slate-900/20"
                >
                    <img
                        src={ABOUT_HERO_IMAGE}
                        alt="Bechedaw team and community"
                        className="absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-emerald-950/75" />

                    <div className="relative grid grid-cols-1 gap-8 p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
                        <div className="space-y-5 lg:col-span-7">
                            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
                                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                                About Bechedaw.com
                            </span>
                            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                                Reimagining{" "}
                                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-300 bg-clip-text text-transparent">
                                    pre-owned commerce
                                </span>{" "}
                                for Bangladesh.
                            </h1>
                            <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                                Built in Dhaka for buyers and sellers who value verified quality,
                                fair pricing, and AI-assisted discovery without clutter.
                            </p>
                            <div className="flex flex-wrap gap-3 pt-1">
                                <Link
                                    href="/listings"
                                    className="rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-emerald-400"
                                >
                                    Browse Listings
                                </Link>
                                <Link
                                    href="/contact"
                                    className="rounded-2xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
                                >
                                    Talk to Our Team
                                </Link>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5 lg:col-span-5">
                            {STATS.map((stat) => (
                                <div
                                    key={stat.label}
                                    className="group rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition hover:-translate-y-1 hover:border-emerald-400/50"
                                >
                                    <div className={`mb-2 h-1.5 w-10 rounded-full bg-gradient-to-r ${stat.accent}`} />
                                    <p className="text-2xl font-extrabold text-white tabular-nums">
                                        {stat.value}
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-slate-300">
                                        {stat.label}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Core Pillars */}
            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {PILLARS.map((pillar) => (
                        <div
                            key={pillar.title}
                            className="group rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
                        >
                            <span
                                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${pillar.badge}`}
                            >
                                Core Principle
                            </span>
                            <h2 className="mt-4 text-xl font-bold text-slate-900 group-hover:text-emerald-700">
                                {pillar.title}
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600">
                                {pillar.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}