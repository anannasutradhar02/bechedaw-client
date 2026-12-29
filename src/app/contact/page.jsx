"use client";

import { useState } from "react";

const CONTACT_BANNER =
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80";

export default function ContactPage() {
    const [form, setForm] = useState({ name: "", email: "", topic: "Support", message: "" });
    const [sent, setSent] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
        setSent(true);
        setForm({ name: "", email: "", topic: "Support", message: "" });
    };

    return (
        <div className="bg-slate-50 py-10">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    {/* Left Colorful Info Card */}
                    <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-900 p-8 text-white shadow-xl lg:col-span-5">
                        <img
                            src={CONTACT_BANNER}
                            alt="Bechedaw support desk"
                            className="absolute inset-0 h-full w-full object-cover opacity-20"
                        />
                        <div className="relative space-y-6">
                            <span className="inline-flex rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                                24/7 Marketplace Desk
                            </span>
                            <h1 className="text-3xl font-extrabold tracking-tight">
                                Let&apos;s solve it together.
                            </h1>
                            <p className="text-sm leading-relaxed text-slate-300">
                                Questions about seller verification, order disputes, or payment
                                receipts? Reach out directly.
                            </p>

                            <div className="space-y-3 pt-2 text-sm">
                                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                                    <p className="text-xs font-semibold text-emerald-300">Email</p>
                                    <p className="mt-0.5 font-semibold">support@bechedaw.com</p>
                                </div>
                                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                                    <p className="text-xs font-semibold text-amber-300">Office</p>
                                    <p className="mt-0.5 font-semibold">Banani, Dhaka 1213, Bangladesh</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Form Card */}
                    <div className="rounded-[2rem] border border-slate-200/80 bg-white p-8 shadow-lg lg:col-span-7 sm:p-10">
                        <h2 className="text-2xl font-bold text-slate-900">Send a Message</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Typically replies within a few business hours.
                        </p>

                        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="Your full name"
                                    className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                                />
                                <input
                                    type="email"
                                    required
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    placeholder="you@example.com"
                                    className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                                />
                            </div>

                            <select
                                value={form.topic}
                                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                            >
                                <option value="Support">Order &amp; Payment Support</option>
                                <option value="Seller">Seller Verification</option>
                                <option value="Report">Listing Moderation Report</option>
                                <option value="Partnership">Partnership</option>
                            </select>

                            <textarea
                                rows={5}
                                required
                                value={form.message}
                                onChange={(e) => setForm({ ...form, message: e.target.value })}
                                placeholder="Write your message..."
                                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                            />

                            <button
                                type="submit"
                                className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:-translate-y-0.5 hover:from-emerald-500 hover:to-teal-500"
                            >
                                Send Message →
                            </button>

                            {sent && (
                                <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                                    ✓ Your message has been received. Our team will contact you soon.
                                </p>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}