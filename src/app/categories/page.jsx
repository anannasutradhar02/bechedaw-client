"use client";

import Link from "next/link";
import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import ListingsSection from "@/components/ListingsSection";

const CATEGORY_CARDS = [
    {
        name: "Electronics",
        tagline: "Phones, laptops, cameras & audio",
        gradient: "from-indigo-950/90 via-slate-900/60 to-transparent",
        ring: "ring-indigo-400/40",
        image:
            "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    },
    {
        name: "Furniture",
        tagline: "Sofas, study desks, wardrobes & decor",
        gradient: "from-amber-950/90 via-slate-900/60 to-transparent",
        ring: "ring-amber-400/40",
        image:
            "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
    },
    {
        name: "Vehicles",
        tagline: "Motorcycles, scooters & commuter cars",
        gradient: "from-emerald-950/90 via-slate-900/60 to-transparent",
        ring: "ring-emerald-400/40",
        image:
            "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80",
    },
    {
        name: "Books",
        tagline: "Academic texts, novels & exam guides",
        gradient: "from-cyan-950/90 via-slate-900/60 to-transparent",
        ring: "ring-cyan-400/40",
        image:
            "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80",
    },
    {
        name: "Fashion",
        tagline: "Jackets, sneakers, watches & bags",
        gradient: "from-rose-950/90 via-slate-900/60 to-transparent",
        ring: "ring-rose-400/40",
        image:
            "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80",
    },
    {
        name: "Home Appliances",
        tagline: "Microwaves, air fryers, fans & fridges",
        gradient: "from-teal-950/90 via-slate-900/60 to-transparent",
        ring: "ring-teal-400/40",
        image:
            "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80",
    },
];

function CategoriesContent() {
    const searchParams = useSearchParams();
    const selectedName = (searchParams.get("name") || "").toLowerCase();

    const activeCategory = useMemo(
        () =>
            CATEGORY_CARDS.find((c) => c.name.toLowerCase() === selectedName)?.name ||
            "",
        [selectedName]
    );

    return (
        <div className="bg-slate-50 pb-16">
            <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-8 text-white shadow-xl sm:p-12">
                    <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
                    <span className="inline-flex rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                        Curated Departments
                    </span>
                    <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
                        Explore by{" "}
                        <span className="bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent">
                            Category
                        </span>
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
                        Pick a department to browse verified pre-owned deals with vibrant
                        filtering and instant seller details.
                    </p>

                    <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {CATEGORY_CARDS.map((cat) => {
                            const isSelected = activeCategory === cat.name;
                            return (
                                <Link
                                    key={cat.name}
                                    href={`/categories?name=${encodeURIComponent(cat.name.toLowerCase())}`}
                                    className={`group relative h-44 overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${isSelected
                                            ? `border-emerald-400 ring-2 ${cat.ring}`
                                            : "border-white/15"
                                        }`}
                                >
                                    <img
                                        src={cat.image}
                                        alt={cat.name}
                                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                    <div className={`absolute inset-0 bg-gradient-to-t ${cat.gradient}`} />
                                    <div className="relative flex h-full flex-col justify-between p-5">
                                        <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                                            {isSelected ? "Active Filter" : "Browse"}
                                        </span>
                                        <div>
                                            <h2 className="text-xl font-bold text-white">{cat.name}</h2>
                                            <p className="mt-0.5 text-xs text-slate-200">{cat.tagline}</p>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            <ListingsSection showFilters={true} limit={9} />
        </div>
    );
}

export default function CategoriesPage() {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-7xl px-4 py-12">
                    <div className="h-96 animate-pulse rounded-3xl bg-white" />
                </div>
            }
        >
            <CategoriesContent />
        </Suspense>
    );
}