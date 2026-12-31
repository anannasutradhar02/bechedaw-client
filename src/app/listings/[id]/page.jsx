"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

const LOCAL_WISHLIST_KEY = "bechedaw_wishlist_ids";

function getAuthToken() {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("bechedaw_token") ||
    localStorage.getItem("token") ||
    ""
  );
}

function readLocalWishlist() {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_WISHLIST_KEY) || "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

function writeLocalWishlist(ids) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify([...new Set(ids)]));
}

function isValidImageSrc(src) {
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/")
  );
}

function isListingSold(item) {
  if (!item) return false;
  const status = String(item?.status || item?.listingStatus || "").toLowerCase();
  const stock = item?.stock ?? item?.quantity;
  return (
    status === "sold" ||
    Boolean(item?.isSold) ||
    (stock !== undefined && Number(stock) <= 0)
  );
}

function ListingDetailsContent() {
  const { id } = useParams();
  const router = useRouter();
  const listingId = String(id || "");

  const [listing, setListing] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeImg, setActiveImg] = useState(0);
  const [brokenImages, setBrokenImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");

  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistNotice, setWishlistNotice] = useState("");

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      const target = listingId ? `/listings/${listingId}` : "/listings";
      router.replace(`/login?callbackUrl=${encodeURIComponent(target)}`);
    }
  }, [listingId, router]);

  useEffect(() => {
    if (!listingId) return;
    let active = true;

    async function loadDetails() {
      setLoading(true);
      setError("");
      setActiveImg(0);
      setBrokenImages({});
      setWishlistNotice("");
      try {
        const data = await apiRequest(`/api/listings/${listingId}`);
        if (!active) return;
        const item = data.listing || data.data || data;
        setListing(item);
        setReviews(data.reviews || item.reviews || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Failed to load listing.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      active = false;
    };
  }, [listingId]);

  useEffect(() => {
    if (!listingId) return;
    let active = true;

    const localIds = readLocalWishlist();
    setWishlisted(localIds.includes(listingId));

    const token = getAuthToken();
    if (!token) return;

    apiRequest("/api/auth/me", { token })
      .then((data) => {
        if (!active) return;
        setCurrentUser(data?.user || data || null);
      })
      .catch(() => {
        // Ignore auth profile error on public details view
      });

    apiRequest("/api/wishlist", { token })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.wishlist) ? data.wishlist : [];
        const serverIds = list.map((entry) => String(entry.listingId || entry._id));
        const exists = serverIds.includes(listingId);
        setWishlisted(exists);
        const merged = exists
          ? [...new Set([...localIds, listingId])]
          : localIds.filter((itemId) => itemId !== listingId);
        writeLocalWishlist(merged);
      })
      .catch(() => {
        // Keep local wishlist state if API check fails
      });

    return () => {
      active = false;
    };
  }, [listingId]);

  const images = useMemo(() => {
    if (!listing) return [];
    const rawList = Array.isArray(listing.images) && listing.images.length
      ? listing.images
      : [listing.image, listing.imageUrl, listing.thumbnail];
    return rawList.map((src) => (typeof src === "string" ? src.trim() : "")).filter(isValidImageSrc);
  }, [listing]);

  const trustStats = useMemo(() => {
    const ratings = reviews
      .map((r) => Number(r?.rating))
      .filter((n) => Number.isFinite(n) && n > 0);
    const count = ratings.length || Number(listing?.reviewCount || 0);
    const avg = ratings.length
      ? (ratings.reduce((sum, n) => sum + n, 0) / ratings.length).toFixed(1)
      : listing?.sellerRating
        ? Number(listing.sellerRating).toFixed(1)
        : null;
    return { avg, count };
  }, [reviews, listing]);

  const isOwnListing = useMemo(() => {
    if (!listing || !currentUser) return false;
    const sellerId = String(listing.sellerId || listing.userId || "");
    const userId = String(currentUser.id || currentUser._id || currentUser.sub || "");
    if (sellerId && userId && sellerId === userId) return true;
    const sellerEmail = String(listing.sellerEmail || "").trim().toLowerCase();
    const userEmail = String(currentUser.email || "").trim().toLowerCase();
    return Boolean(sellerEmail && userEmail && sellerEmail === userEmail);
  }, [listing, currentUser]);

  const isSold = useMemo(() => isListingSold(listing), [listing]);

  async function handleToggleWishlist() {
    if (!listingId || wishlistLoading) return;
    setWishlistNotice("");

    const token = getAuthToken();
    if (!token) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/listings/${listingId}`)}`);
      return;
    }

    const previousState = wishlisted;
    const nextOptimistic = !previousState;
    setWishlisted(nextOptimistic);
    setWishlistLoading(true);

    try {
      const res = await apiRequest("/api/wishlist/toggle", {
        method: "POST",
        token,
        body: JSON.stringify({ listingId }),
      });

      const confirmed =
        typeof res?.wishlisted === "boolean" ? res.wishlisted : nextOptimistic;
      setWishlisted(confirmed);

      const currentIds = readLocalWishlist();
      const updatedIds = confirmed
        ? [...new Set([...currentIds, listingId])]
        : currentIds.filter((itemId) => itemId !== listingId);
      writeLocalWishlist(updatedIds);

      setWishlistNotice(
        confirmed
          ? isOwnListing
            ? "Bookmarked to your wishlist."
            : "Saved to your wishlist."
          : isOwnListing
            ? "Removed bookmark from your wishlist."
            : "Removed from your wishlist."
      );
    } catch (err) {
      setWishlisted(previousState);
      setWishlistNotice(err.message || "Failed to update wishlist.");
    } finally {
      setWishlistLoading(false);
    }
  }

  async function handleBuyNow(e) {
    e.preventDefault();
    setNotice("");

    if (isSold) {
      setNotice("This product has already been sold.");
      return;
    }

    if (isOwnListing) {
      setNotice("You cannot purchase your own listing.");
      return;
    }

    const token = getAuthToken();
    if (!token) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/listings/${listingId}`)}`);
      return;
    }

    setBuying(true);
    try {
      const res = await apiRequest("/api/orders", {
        method: "POST",
        token,
        body: JSON.stringify({
          listingId,
          shippingAddress: shippingAddress.trim(),
        }),
      });

      const orderId = res.order?._id || res.orderId || res._id;
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }

      setNotice("Order created! Redirecting to checkout...");
      router.push(
        orderId ? `/dashboard/user/orders/${orderId}` : "/dashboard/user/orders"
      );
    } catch (err) {
      setNotice(err.message || "Failed to place order. Please try again.");
    } finally {
      setBuying(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-slate-50 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="h-[460px] animate-pulse rounded-[2rem] border border-slate-200/80 bg-white lg:col-span-7" />
            <div className="h-[460px] animate-pulse rounded-[2rem] border border-slate-200/80 bg-white lg:col-span-5" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="bg-slate-50 py-16">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <div className="rounded-[2rem] border border-rose-200/90 bg-white p-10 shadow-lg">
            <span className="inline-flex rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
              Unavailable
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
              Listing unavailable
            </h1>
            <p className="mt-2 text-sm text-rose-600">
              {error || "Listing not found."}
            </p>
            <Link
              href="/listings"
              className="mt-6 inline-block rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              Back to Listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentSrc = images[activeImg] || "";
  const showCurrentImage = Boolean(currentSrc) && !brokenImages[currentSrc];

  const isErrorNotice =
    notice &&
    (notice.toLowerCase().includes("fail") ||
      notice.toLowerCase().includes("error") ||
      notice.toLowerCase().includes("cannot") ||
      notice.toLowerCase().includes("sold"));

  const isWishlistError =
    wishlistNotice &&
    (wishlistNotice.toLowerCase().includes("fail") ||
      wishlistNotice.toLowerCase().includes("error"));

  return (
    <section className="bg-slate-50 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/listings"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
          >
            ← Back to Listings
          </Link>

          <Link
            href="/wishlist"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          >
            ♥ View Wishlist
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Gallery */}
          <div className="space-y-4 lg:col-span-7">
            <div className="group relative h-[360px] overflow-hidden rounded-[2rem] border border-slate-200/80 bg-slate-900 shadow-xl shadow-slate-900/10 sm:h-[460px]">
              {showCurrentImage ? (
                <img
                  src={currentSrc}
                  alt={listing.title}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentSrc]: true }))
                  }
                  className={`h-full w-full object-cover transition-transform duration-700 ${isSold ? "grayscale opacity-80" : "group-hover:scale-105"
                    }`}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-900 to-emerald-950 text-sm font-medium text-slate-300">
                  No Image Available
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-500 px-3.5 py-1 text-xs font-bold text-slate-950 shadow-sm">
                  {listing.category || "General"}
                </span>
                <span className="rounded-full bg-white/90 px-3.5 py-1 text-xs font-semibold capitalize text-slate-900 backdrop-blur-md">
                  {listing.condition || "used"}
                </span>
                {isSold && (
                  <span className="rounded-full bg-rose-600 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wide text-white shadow-sm">
                    SOLD
                  </span>
                )}
              </div>
              {images.length > 1 && (
                <span className="absolute bottom-4 right-4 rounded-full border border-white/20 bg-slate-950/65 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md tabular-nums">
                  {activeImg + 1} / {images.length}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 transition-all ${activeImg === idx
                      ? "border-emerald-500 ring-2 ring-emerald-500/25"
                      : "border-slate-200 opacity-70 hover:opacity-100"
                      }`}
                  >
                    <img
                      src={src}
                      alt={`${listing.title} preview ${idx + 1}`}
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [src]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details & Checkout */}
          <div className="lg:col-span-5">
            <div className="space-y-5 rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                {isSold ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-rose-700 ring-1 ring-rose-200/80">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                    Sold Out
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200/70">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Verified Listing
                  </span>
                )}
                <span className="text-slate-500">
                  {listing.location || "Bangladesh"}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {listing.title}
              </h1>

              <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 px-5 py-4 text-white shadow-md">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Price
                </span>
                <span className="text-3xl font-extrabold tabular-nums">
                  ৳ {Number(listing.price || 0).toLocaleString()}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-600">
                {listing.description}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl border border-slate-200/70 bg-slate-50 p-3.5">
                  <span className="font-medium text-slate-400">Condition</span>
                  <p className="mt-0.5 font-bold capitalize text-slate-900">
                    {listing.condition || "used"}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/70 bg-slate-50 p-3.5">
                  <span className="font-medium text-slate-400">Seller Trust</span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {trustStats.avg ? `${trustStats.avg} ★ (${trustStats.count})` : "New Seller"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleWishlist}
                disabled={wishlistLoading}
                className={`w-full rounded-2xl border px-4 py-3 text-sm font-bold transition disabled:opacity-50 ${wishlisted
                  ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  : "border-slate-200 bg-white text-slate-800 hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-700"
                  }`}
              >
                {wishlistLoading
                  ? isOwnListing
                    ? "Updating Bookmark..."
                    : "Updating Wishlist..."
                  : wishlisted
                    ? isOwnListing
                      ? "♥ Bookmarked Listing"
                      : "♥ Saved in Wishlist"
                    : isOwnListing
                      ? "♡ Bookmark Listing"
                      : "♡ Add to Wishlist"}
              </button>

              {wishlistNotice && (
                <p
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${isWishlistError
                    ? "border border-rose-200 bg-rose-50 text-rose-700"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                >
                  {wishlistNotice}
                </p>
              )}

              {isSold ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-xs font-bold text-rose-800">
                  This item has already been sold and is no longer available for purchase.
                </div>
              ) : isOwnListing ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800">
                  This is your listing. Purchasing is disabled for the seller.
                </div>
              ) : (
                <form
                  onSubmit={handleBuyNow}
                  className="space-y-3.5 rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/50 to-slate-50 p-5"
                >
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Shipping Address
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="House, Road, Area, Dhaka"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <button
                    type="submit"
                    disabled={buying}
                    className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:-translate-y-0.5 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50"
                  >
                    {buying ? "Processing..." : "Buy Now →"}
                  </button>
                  {notice && (
                    <p
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${isErrorNotice
                        ? "border border-rose-200 bg-rose-50 text-rose-700"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                    >
                      {notice}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Buyer Reviews */}
        <div className="mt-12 rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Buyer Reviews ({reviews.length})
            </h2>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200/70">
              Verified Buyers Only
            </span>
          </div>

          {reviews.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No reviews yet.</p>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {reviews.map((rev, idx) => (
                <div
                  key={rev._id || idx}
                  className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-5 transition hover:border-emerald-200 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                      Rating: {rev.rating}/5
                    </span>
                    {rev.reviewerName && (
                      <span className="text-xs font-medium text-slate-500">
                        {rev.reviewerName}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ListingDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-slate-50 py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="h-[460px] animate-pulse rounded-[2rem] border border-slate-200/80 bg-white" />
          </div>
        </div>
      }
    >
      <ListingDetailsContent />
    </Suspense>
  );
}