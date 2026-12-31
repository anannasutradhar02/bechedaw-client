"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ListingsSection from "@/components/ListingsSection";
import { apiRequest } from "@/lib/api";

const DEFAULT_CATEGORY_CARDS = [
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

const FALLBACK_STYLE = {
    gradient: "from-slate-950/90 via-slate-900/60 to-transparent",
    ring: "ring-emerald-400/40",
    image:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
};

function normalizeCategoryName(item) {
    if (!item) return "";
    if (typeof item === "string") return item.trim();
    return String(
        item.name || item.title || item.categoryName || item.slug || ""
    ).trim();
}

function CategoriesContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const selectedName = (searchParams.get("name") || "").trim().toLowerCase();

    const [categories, setCategories] = useState(DEFAULT_CATEGORY_CARDS);

    useEffect(() => {
        let active = true;

        async function loadCategories() {
            try {
                const data = await apiRequest("/api/categories");
                if (!active) return;

                const rawList = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.categories)
                        ? data.categories
                        : Array.isArray(data?.data)
                            ? data.data
                            : [];

                if (!rawList.length) return;

                const defaultsByKey = new Map(
                    DEFAULT_CATEGORY_CARDS.map((cat) => [cat.name.toLowerCase(), cat])
                );

                const merged = [];
                const seen = new Set();

                for (const entry of rawList) {
                    if (typeof entry === "object" && entry && entry.isActive === false) {
                        continue;
                    }
                    const name = normalizeCategoryName(entry);
                    if (!name) continue;
                    const key = name.toLowerCase();
                    if (seen.has(key)) continue;
                    seen.add(key);

                    const preset = defaultsByKey.get(key);
                    const apiImage =
                        typeof entry === "object" && entry
                            ? entry.image || entry.imageUrl || entry.thumbnail
                            : "";

                    merged.push({
                        name,
                        tagline:
                            (typeof entry === "object" && entry?.tagline) ||
                            (typeof entry === "object" && entry?.description) ||
                            preset?.tagline ||
                            `Browse verified ${name} listings`,
                        gradient: preset?.gradient || FALLBACK_STYLE.gradient,
                        ring: preset?.ring || FALLBACK_STYLE.ring,
                        image: apiImage || preset?.image || FALLBACK_STYLE.image,
                    });
                }

                for (const preset of DEFAULT_CATEGORY_CARDS) {
                    const key = preset.name.toLowerCase();
                    if (seen.has(key)) continue;
                    seen.add(key);
                    merged.push(preset);
                }

                if (merged.length) {
                    setCategories(merged);
                }
            } catch {
                // Keep default cards if public categories endpoint is unavailable
            }
        }

        loadCategories();
        return () => {
            active = false;
        };
    }, []);

    const activeCategory = useMemo(() => {
        if (!selectedName) return "";
        const matched = categories.find(
            (c) => c.name.toLowerCase() === selectedName
        );
        return matched ? matched.name : searchParams.get("name") || "";
    }, [categories, selectedName, searchParams]);

    const handleCategoryChange = (nextCategory) => {
        const trimmed = String(nextCategory || "").trim();
        if (!trimmed) {
            router.replace("/categories", { scroll: false });
            return;
        }
        router.replace(`/categories?name=${encodeURIComponent(trimmed.toLowerCase())}`, {
            scroll: false,
        });
    };

    return (
        <div className="bg-slate-50 pb-16">
            <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-8 text-white shadow-xl sm:p-12">
                    <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />

                    <div className="relative flex flex-wrap items-end justify-between gap-4">
                        <div>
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
                        </div>

                        {activeCategory && (
                            <Link
                                href="/categories"
                                className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
                            >
                                Clear Filter ({activeCategory})
                            </Link>
                        )}
                    </div>

                    <div className="relative mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {categories.map((cat) => {
                            const isSelected =
                                activeCategory.toLowerCase() === cat.name.toLowerCase();
                            return (
                                <Link
                                    key={cat.name}
                                    href={`/categories?name=${encodeURIComponent(cat.name.toLowerCase())}`}
                                    className={`group relative block h-44 overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${isSelected
                                            ? `border-emerald-400 ring-2 ${cat.ring}`
                                            : "border-white/15"
                                        }`}
                                >
                                    <img
                                        src={cat.image}
                                        alt={cat.name}
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                    <div
                                        className={`absolute inset-0 bg-gradient-to-t ${cat.gradient}`}
                                    />
                                    <div className="relative z-10 flex h-full flex-col justify-between p-5">
                                        <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                                            {isSelected ? "Active Filter" : "Browse"}
                                        </span>
                                        <div>
                                            <h2 className="text-xl font-bold text-white">
                                                {cat.name}
                                            </h2>
                                            <p className="mt-0.5 text-xs text-slate-200">
                                                {cat.tagline}
                                            </p>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            <ListingsSection
                showFilters={true}
                limit={9}
                category={activeCategory}
                onCategoryChange={handleCategoryChange}
            />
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