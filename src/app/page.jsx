"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const HERO_IMAGES = {
  main: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85",
  electronics:
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=80",
  furniture:
    "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=700&q=80",
};

const CTA_IMAGE =
  "https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=1400&q=80";

const STEPS = [
  {
    step: "01",
    title: "Create your account",
    desc: "Sign up as a Buyer or apply to become a verified Seller in minutes.",
  },
  {
    step: "02",
    title: "List or browse items",
    desc: "Explore admin-moderated pre-owned goods or post your own listings.",
  },
  {
    step: "03",
    title: "Secure transaction",
    desc: "Checkout safely with verified payment tracking and digital receipts.",
  },
  {
    step: "04",
    title: "Receive & review",
    desc: "Confirm delivery and share honest feedback with the community.",
  },
];

const CATEGORIES = [
  {
    name: "Electronics",
    image:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Furniture",
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Vehicles",
    image:
      "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Books",
    image:
      "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Fashion",
    image:
      "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Home Appliances",
    image:
      "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=600&q=80",
  },
];

const BENEFITS = [
  {
    title: "Verified Sellers",
    desc: "Admin-reviewed applications and ongoing seller status checks.",
  },
  {
    title: "Moderated Listings",
    desc: "Strict approval workflow prevents spam and policy violations.",
  },
  {
    title: "Secure Payments",
    desc: "Server-verified gateway callbacks with unique transaction IDs.",
  },
  {
    title: "Community Reviews",
    desc: "Honest reviews unlocked strictly after verified order delivery.",
  },
  {
    title: "AI Shopping Assistant",
    desc: "Smart, grounded answers powered by real marketplace inventory.",
  },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `${API_URL}/api/listings?status=approved&featured=true&limit=6`,
          { credentials: "include" }
        );
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        if (active) setFeatured(data.listings || data || []);
      } catch {
        if (active) setFeatured([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="scroll-smooth bg-slate-50 text-slate-900">
      {/* 1. Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-14 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-[2rem] border border-slate-200/80 bg-gradient-to-br from-white via-slate-50 to-emerald-50/50 p-7 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)] sm:p-10 lg:p-14"
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-slate-900/5 blur-3xl" />

          <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Trusted Recommerce Platform in Bangladesh
              </span>

              <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem]">
                Buy &amp; sell verified{" "}
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  pre-owned goods
                </span>{" "}
                with confidence.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600">
                Bechedaw.com connects buyers and approved sellers with moderated
                listings, server-verified payments, and an AI shopping assistant.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/listings"
                  className="rounded-2xl bg-slate-900 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-emerald-600/25"
                >
                  Explore Listings →
                </Link>
                <Link
                  href="/dashboard/user/become-seller"
                  className="rounded-2xl border border-slate-300/80 bg-white px-7 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50"
                >
                  Start Selling
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-medium text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  100% Moderated Listings
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Verified Payments
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  AI Powered Search
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="grid grid-cols-12 gap-3.5">
                <div className="group relative col-span-7 h-80 overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-2xl shadow-slate-900/15 sm:h-[400px]">
                  <img
                    src={HERO_IMAGES.main}
                    alt="Bechedaw marketplace showcase"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-white/20 bg-white/15 px-4 py-3 text-white backdrop-blur-md">
                    <div>
                      <p className="text-[11px] font-semibold text-emerald-300">
                        Live Marketplace
                      </p>
                      <p className="text-sm font-bold">Verified Deals Every Day</p>
                    </div>
                    <span className="rounded-xl bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">
                      Active
                    </span>
                  </div>
                </div>

                <div className="col-span-5 flex flex-col gap-3.5">
                  <div className="group relative h-[152px] overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-lg sm:h-[193px]">
                    <img
                      src={HERO_IMAGES.electronics}
                      alt="Verified electronics"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-900 backdrop-blur-sm">
                      Electronics
                    </span>
                  </div>

                  <div className="group relative h-[152px] overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-lg sm:h-[193px]">
                    <img
                      src={HERO_IMAGES.furniture}
                      alt="Pre-owned furniture"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">
                      Furniture
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 2. Featured Listings */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
              Curated Picks
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Featured Listings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Approved pre-owned items ready for secure checkout
            </p>
          </div>
          <Link
            href="/listings"
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
          >
            View all listings →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-3xl border border-slate-200/80 bg-white"
              />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            No featured approved listings right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((item) => {
              const id = item._id || item.id;
              return (
                <article
                  key={id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_20px_35px_-12px_rgba(15,23,42,0.12)]"
                >
                  <div className="relative h-52 overflow-hidden bg-slate-100">
                    <img
                      src={
                        item.images?.[0] ||
                        item.image ||
                        "https://placehold.co/600x400/0f172a/e2e8f0?text=Bechedaw"
                      }
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent" />
                    {item.condition && (
                      <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold capitalize text-slate-800 shadow-xs backdrop-blur-md">
                        {item.condition}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex justify-between text-xs font-medium text-slate-400">
                        <span className="capitalize text-emerald-700">
                          {item.category}
                        </span>
                        <span>{item.location || "Bangladesh"}</span>
                      </div>
                      <h3 className="mt-1.5 line-clamp-1 text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-700">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums">
                        ৳{Number(item.price || 0).toLocaleString()}
                      </span>
                      <Link
                        href={`/listings/${id}`}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Popular Categories
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Jump straight into our most active marketplace sections
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              href={`/categories?name=${encodeURIComponent(cat.name.toLowerCase())}`}
              className="group relative h-36 overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-110 group-hover:opacity-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/30 to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5">
                <p className="text-sm font-bold text-white transition-transform group-hover:translate-x-0.5">
                  {cat.name}
                </p>
                <p className="text-[11px] font-medium text-emerald-300 opacity-0 transition-opacity group-hover:opacity-100">
                  Explore →
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. How Bechedaw.com Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            How Bechedaw.com Works
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Four simple steps to safe and verified buying &amp; selling
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div
              key={s.step}
              className="group rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-200/70 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                {s.step}
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                {s.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Why Choose Bechedaw */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Why Choose Bechedaw.com?
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {BENEFITS.map((b) => (
            <div
              key={b.title}
              className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
            >
              <div className="mb-3 h-1.5 w-8 rounded-full bg-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900">{b.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                {b.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Premium CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-slate-900 shadow-2xl shadow-slate-900/20">
          <img
            src={CTA_IMAGE}
            alt="Start selling on Bechedaw"
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-emerald-950/80" />

          <div className="relative flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-12">
            <div className="max-w-xl">
              <span className="inline-flex rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                Zero hassle selling
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
                Ready to declutter and earn?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Submit your seller application or publish your first approved
                listing today and reach thousands of verified buyers.
              </p>
            </div>
            <Link
              href="/dashboard/user/become-seller"
              className="shrink-0 rounded-2xl bg-emerald-500 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Start Selling Today →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}