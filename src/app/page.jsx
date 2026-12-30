"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Camera,
  CheckCircle2,
  Cpu,
  Armchair,
  Car,
  BookOpen,
  Shirt,
  Plug,
  MapPin,
  MessageSquareQuote,
  PackageCheck,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  UserPlus,
  Wallet,
} from "lucide-react";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
  ? String(RAW_API_URL).replace(/\/+$/, "")
  : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1400&q=85";

const CATEGORY_CARDS = [
  {
    name: "Electronics",
    slug: "electronics",
    icon: Cpu,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    tagline: "Laptops, phones, cameras & audio",
  },
  {
    name: "Furniture",
    slug: "furniture",
    icon: Armchair,
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
    tagline: "Sofas, desks, wardrobes & decor",
  },
  {
    name: "Vehicles",
    slug: "vehicles",
    icon: Car,
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80",
    tagline: "Motorcycles, scooters & cars",
  },
  {
    name: "Books",
    slug: "books",
    icon: BookOpen,
    image:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80",
    tagline: "Academic, novels & exam guides",
  },
  {
    name: "Fashion",
    slug: "fashion",
    icon: Shirt,
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80",
    tagline: "Jackets, sneakers, bags & watches",
  },
  {
    name: "Home Appliances",
    slug: "home-appliances",
    icon: Plug,
    image:
      "https://images.unsplash.com/photo-1585659722983-3a675dabf23d?auto=format&fit=crop&w=800&q=80",
    tagline: "Microwaves, AC, air fryers & fans",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Create your account (as Buyer or Seller).",
    description:
      "Sign up in seconds to shop deals or submit seller details for verification.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "List your product or browse listings.",
    description:
      "Upload clear photos and specs to sell, or filter approved pre-owned items.",
    icon: Camera,
  },
  {
    step: "03",
    title: "Complete a secure transaction.",
    description:
      "Confirm order details with transparent pricing and protected checkout.",
    icon: Wallet,
  },
  {
    step: "04",
    title: "Receive your product and leave a review.",
    description:
      "Inspect your delivery and rate the seller to build community trust.",
    icon: PackageCheck,
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    title: "Verified Sellers",
    description:
      "NID/document review and admin approval keep storefronts accountable.",
    icon: Store,
  },
  {
    title: "Moderated Listings",
    description:
      "Every submission is checked for accuracy, condition tags, and fair pricing.",
    icon: SearchCheck,
  },
  {
    title: "Secure Payments",
    description:
      "Protected order flows and tracked transactions across Bangladesh.",
    icon: ShieldCheck,
  },
  {
    title: "Community Reviews",
    description:
      "Real buyer feedback helps you spot dependable gear before you commit.",
    icon: Star,
  },
  {
    title: "AI Shopping Assistant",
    description:
      "Compare specs, estimate fair second-hand value, and narrow down options.",
    icon: Bot,
  },
];

const FALLBACK_LISTINGS = [
  {
    _id: "demo-1",
    title: "MacBook Air M1 8GB / 256GB — Clean Battery",
    shortDescription: "Includes original MagSafe charger, zero dents, battery health 92%.",
    price: 76500,
    category: "Electronics",
    condition: "Like New",
    location: "Banani, Dhaka",
    status: "active",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
  },
  {
    _id: "demo-2",
    title: "Nordic Fabric 3-Seater Sofa",
    shortDescription: "Stain-resistant upholstery, solid wood legs, lightly used in apartment.",
    price: 24500,
    category: "Furniture",
    condition: "Good",
    location: "Dhanmondi, Dhaka",
    status: "active",
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80",
  },
  {
    _id: "demo-3",
    title: "Honda CB Hornet 160R (2023)",
    shortDescription: "BRTA papers updated, single owner, timely serviced with records.",
    price: 168000,
    category: "Vehicles",
    condition: "Verified",
    location: "Uttara, Dhaka",
    status: "active",
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80",
  },
];

const FALLBACK_TESTIMONIALS = [
  {
    id: "rev-1",
    author: "Tanvir Ahmed",
    role: "Buyer • Gulshan",
    rating: 5,
    quote:
      "Bought a pre-owned mirrorless lens that matched every photo. Smooth handover and zero guesswork.",
  },
  {
    id: "rev-2",
    author: "Nusrat Jahan",
    role: "Verified Seller • Dhanmondi",
    rating: 5,
    quote:
      "Approval was straightforward, and serious buyers message directly instead of lowballing endlessly.",
  },
  {
    id: "rev-3",
    author: "Mahmudul Hasan",
    role: "Buyer • Mirpur",
    rating: 5,
    quote:
      "The AI assistant helped me compare fair prices before checking out my standing desk.",
  },
];

function isItemSold(item) {
  const status = String(item?.status || item?.listingStatus || "").toLowerCase();
  const stock = item?.stock ?? item?.quantity;
  return (
    status === "sold" ||
    Boolean(item?.isSold) ||
    (stock !== undefined && Number(stock) <= 0)
  );
}

function normalizeListings(payload) {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.listings)
      ? payload.listings
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

  return list
    .filter((item) => {
      const status = String(
        item?.status || item?.approvalStatus || "approved"
      ).toLowerCase();
      return (
        status === "approved" ||
        status === "active" ||
        status === "published" ||
        status === "sold" ||
        Boolean(item?.isSold)
      );
    })
    .slice(0, 6);
}

function normalizeTestimonials(payload) {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.reviews)
      ? payload.reviews
      : Array.isArray(payload?.testimonials)
        ? payload.testimonials
        : [];
  return list.slice(0, 3);
}

function ListingSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="h-52 w-full animate-pulse bg-slate-200" />
          <div className="space-y-3 p-5">
            <div className="flex justify-between gap-2">
              <div className="h-4 w-20 animate-pulse rounded-full bg-slate-200" />
              <div className="h-4 w-16 animate-pulse rounded-full bg-slate-200" />
            </div>
            <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-6 w-24 animate-pulse rounded bg-slate-200" />
              <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [listingsError, setListingsError] = useState("");
  const [testimonials, setTestimonials] = useState([]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        setLoadingListings(true);
        setListingsError("");
        const res = await fetch(`${API_BASE}/listings?includeSold=true&limit=6`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Could not load featured listings.");
        }
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        const normalized = normalizeListings(data);
        setListings(normalized);
      } catch (err) {
        if (!active) return;
        setListingsError(
          err instanceof Error ? err.message : "Failed to load listings."
        );
        setListings(FALLBACK_LISTINGS);
      } finally {
        if (active) setLoadingListings(false);
      }
    })();

    (async () => {
      try {
        const res = await fetch(`${API_BASE}/reviews?featured=true&limit=3`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        const normalized = normalizeTestimonials(data);
        if (normalized.length > 0) {
          setTestimonials(normalized);
        }
      } catch {
        // Keep fallback testimonials when API is unavailable
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const visibleTestimonials =
    testimonials.length > 0 ? testimonials : FALLBACK_TESTIMONIALS;

  return (
    <MotionConfig reducedMotion="user">
      <div className="scroll-smooth bg-slate-50 text-slate-900">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[56rem] -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-6 lg:col-span-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Verified Recommerce Marketplace • Bangladesh
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Buy and sell verified pre-owned goods with confidence.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-300">
                Discover inspected electronics, furniture, vehicles, books, and
                home appliances from approved sellers—or list your unused gear in
                minutes with AI-assisted pricing.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/dashboard/seller/listings/new"
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-emerald-400"
                >
                  Start Selling
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#featured-listings"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-emerald-400/50 hover:bg-white/10"
                >
                  Explore Listings
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-left">
                <div>
                  <p className="text-xl font-extrabold text-white">100%</p>
                  <p className="text-xs text-slate-400">Moderated Posts</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-emerald-400">NID</p>
                  <p className="text-xs text-slate-400">Seller Vetting</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-white">AI</p>
                  <p className="text-xs text-slate-400">Deal Guidance</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="relative lg:col-span-6"
            >
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900 shadow-2xl">
                <img
                  src={HERO_IMAGE}
                  alt="Pre-owned marketplace checkout and verified items"
                  className="h-[360px] w-full object-cover sm:h-[440px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/75 p-4 backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">
                        Escrow-Ready &amp; Reviewed
                      </p>
                      <p className="text-xs text-slate-300">
                        Dhaka, Chattogram, Sylhet &amp; nationwide
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/listings"
                    className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 hover:text-slate-950"
                  >
                    All Items →
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Popular Categories */}
        <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Categories
              </span>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                Popular Categories
              </h2>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-600"
            >
              View all categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_CARDS.map((cat, index) => {
              const Icon = cat.icon;
              return (
                <motion.div
                  key={cat.slug}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: index * 0.04 }}
                  className="min-w-0"
                >
                  <Link
                    href={`/listings?category=${cat.slug}`}
                    className="group relative flex min-h-[210px] w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-950 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-55"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/20" />
                    <div className="relative z-10 mt-auto flex w-full min-w-0 items-end justify-between gap-3 p-5 pt-12 text-white">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="break-words text-lg font-bold leading-snug text-white">
                          {cat.name}
                        </h3>
                        <p className="mt-1 break-words text-xs leading-relaxed text-slate-200">
                          {cat.tagline}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition group-hover:bg-emerald-500 group-hover:text-slate-950">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Featured Listings (Dynamic) */}
        <section
          id="featured-listings"
          className="border-y border-slate-200/70 bg-white py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Freshly Approved
                </span>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  Featured Listings
                </h2>
              </div>
              <Link
                href="/listings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50/60"
              >
                Browse All Listings <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {listingsError && (
              <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                Showing sample verified listings while live feed reconnects.
              </p>
            )}

            <div className="mt-8">
              {loadingListings ? (
                <ListingSkeletonGrid />
              ) : listings.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
                  <h3 className="text-lg font-bold text-slate-900">
                    No approved listings yet
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                    Be the first to publish a verified pre-owned item or check
                    back shortly for new arrivals.
                  </p>
                  <div className="mt-5 flex justify-center gap-3">
                    <Link
                      href="/dashboard/seller/listings/new"
                      className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
                    >
                      Start Selling
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {listings.map((item, idx) => {
                    const id = item._id || item.id || idx;
                    const title = item.title || "Verified Item";
                    const desc =
                      item.shortDescription ||
                      item.description ||
                      "Inspected pre-owned listing ready for pickup or delivery.";
                    const price = Number(item.price || 0);
                    const category = item.category || "General";
                    const condition = item.condition || "Good";
                    const location = item.location || item.city || "Dhaka";
                    const sold = isItemSold(item);
                    const image =
                      item.image ||
                      (Array.isArray(item.images) && item.images[0]) ||
                      CATEGORY_CARDS[idx % CATEGORY_CARDS.length].image;

                    return (
                      <motion.article
                        key={id}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.35, delay: idx * 0.05 }}
                        className={`group flex flex-col overflow-hidden rounded-3xl border shadow-sm transition ${sold
                            ? "border-rose-200/80 bg-slate-50 opacity-85"
                            : "border-slate-200/80 bg-slate-50/40 hover:-translate-y-1 hover:border-emerald-300/80 hover:bg-white hover:shadow-xl"
                          }`}
                      >
                        <div className="relative h-52 overflow-hidden bg-slate-100">
                          <img
                            src={image}
                            alt={title}
                            className={`h-full w-full object-cover transition duration-500 ${sold ? "grayscale" : "group-hover:scale-105"
                              }`}
                          />
                          <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                            <span className="rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur">
                              {condition}
                            </span>
                            {sold && (
                              <span className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow">
                                SOLD
                              </span>
                            )}
                          </div>
                          <span className="absolute right-3.5 top-3.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-800 backdrop-blur">
                            {category}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="line-clamp-1 text-lg font-bold text-slate-900">
                            {title}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                            {desc}
                          </p>

                          <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{location}</span>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4">
                            <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                              ৳{price.toLocaleString()}
                            </p>
                            {sold ? (
                              <span className="inline-flex cursor-not-allowed items-center rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                                Sold Out
                              </span>
                            ) : (
                              <Link
                                href={`/listings/${id}`}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
                              >
                                View Details
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* How Bechedaw.com Works */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Simple Process
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              How Bechedaw.com Works
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-2xl font-black text-slate-200">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Why Choose Bechedaw.com? */}
        <section className="bg-slate-950 py-16 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Trust &amp; Safety
              </span>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight">
                Why Choose Bechedaw.com?
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {WHY_CHOOSE_ITEMS.map((benefit, idx) => {
                const Icon = benefit.icon;
                return (
                  <motion.div
                    key={benefit.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-emerald-400/50 hover:bg-white/10"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold">{benefit.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {benefit.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Community Voice
              </span>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                What Buyers &amp; Sellers Say
              </h2>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {visibleTestimonials.map((item, idx) => (
              <motion.div
                key={item.id || item._id || idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
              >
                <MessageSquareQuote className="h-6 w-6 text-emerald-600" />
                <p className="mt-4 text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote || item.comment}&rdquo;
                </p>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-sm font-bold text-slate-900">
                    {item.author || item.userName || "Verified Member"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.role || "Bechedaw Community"}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Bottom Seller CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 px-6 py-12 text-white shadow-xl sm:px-12">
            <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-2">
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-100">
                  Turn Unused Gear Into Cash
                </span>
                <h2 className="text-3xl font-extrabold tracking-tight">
                  Ready to start selling on Bechedaw.com?
                </h2>
                <p className="text-sm text-emerald-100/90">
                  Apply for seller verification or create your first listing with
                  transparent buyer protection.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard/user/become-seller"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-50"
                >
                  Start Selling
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/listings"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Explore Listings
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}