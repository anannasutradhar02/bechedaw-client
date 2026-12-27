"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

export default function ListingDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [listing, setListing] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function loadDetails() {
      setLoading(true);
      setError("");
      try {
        const data = await apiRequest(`/api/listings/${id}`);
        if (!active) return;
        const item = data.listing || data.data || data;
        setListing(item);
        setReviews(data.reviews || item.reviews || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Listing load kora jayni");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleBuyNow(e) {
    e.preventDefault();
    setNotice("");

    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("bechedaw_token") || ""
        : "";

    if (!token) {
      router.push("/login");
      return;
    }

    setBuying(true);
    try {
      const res = await apiRequest("/api/orders", {
        method: "POST",
        token,
        body: JSON.stringify({
          listingId: id,
          shippingAddress: shippingAddress.trim(),
        }),
      });

      const orderId = res.order?._id || res.orderId || res._id;
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }

      setNotice("Order তৈরি হয়েছে! Checkout/Orders পেজে যাওয়া হচ্ছে...");
      router.push(orderId ? `/dashboard/user/orders/${orderId}` : "/dashboard/user/orders");
    } catch (err) {
      setNotice(err.message || "Order korte somossa hoyeche");
    } finally {
      setBuying(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-96 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-red-600">
          {error || "Listing pawa jayni"}
        </p>
        <Link
          href="/listings"
          className="mt-4 inline-block rounded-lg bg-black px-4 py-2 text-sm text-white"
        >
          Back to Listings
        </Link>
      </div>
    );
  }

  const images = listing.images?.length ? listing.images : [listing.image].filter(Boolean);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/listings" className="text-sm text-gray-600 hover:underline">
        ← Back to Listings
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border bg-gray-100">
            {images[0] ? (
              <img
                src={images[0]}
                alt={listing.title}
                className="h-96 w-full object-cover"
              />
            ) : (
              <div className="flex h-96 items-center justify-center text-sm text-gray-400">
                No Image
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded bg-gray-100 px-2.5 py-1 font-medium">
              {listing.category || "General"}
            </span>
            <span className="rounded bg-amber-50 px-2.5 py-1 text-amber-800">
              {listing.condition || "used"}
            </span>
          </div>

          <h1 className="text-3xl font-bold">{listing.title}</h1>
          <p className="text-2xl font-extrabold">
            ৳ {Number(listing.price || 0).toLocaleString()}
          </p>
          <p className="text-sm text-gray-600">{listing.description}</p>
          <p className="text-sm text-gray-500">
            Location: <span className="font-medium text-gray-800">{listing.location || "Bangladesh"}</span>
          </p>

          <form onSubmit={handleBuyNow} className="space-y-3 rounded-xl border p-4">
            <label className="block text-sm font-medium">
              Shipping Address
            </label>
            <input
              type="text"
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House, Road, Area, Dhaka"
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={buying}
              className="w-full rounded-lg bg-black py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {buying ? "Processing..." : "Buy Now"}
            </button>
            {notice && <p className="text-sm text-amber-700">{notice}</p>}
          </form>
        </div>
      </div>

      <div className="mt-12 border-t pt-8">
        <h2 className="text-xl font-bold">Buyer Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">Ekono kono review nei.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {reviews.map((rev, idx) => (
              <div key={rev._id || idx} className="rounded-xl border p-4">
                <p className="text-sm font-semibold">Rating: {rev.rating}/5</p>
                <p className="mt-1 text-sm text-gray-600">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}