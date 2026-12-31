"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_BASE = String(RAW_API_URL).replace(/\/+$/, "").endsWith("/api")
    ? String(RAW_API_URL).replace(/\/+$/, "")
    : `${String(RAW_API_URL).replace(/\/+$/, "")}/api`;

const STARTER_PROMPTS = [
    "Budget-friendly phones under ৳15,000?",
    "Any laptops in Dhaka right now?",
    "Show me approved furniture listings",
];

function getAuthToken() {
    if (typeof window === "undefined") return "";
    return (
        localStorage.getItem("bechedaw_token") ||
        localStorage.getItem("token") ||
        ""
    );
}

function getAuthHeaders() {
    const token = getAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function AiChatWidgetContent() {
    const router = useRouter();
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            text: "Hi! I am Bechedaw Assistant. Ask me about available pre-owned items, prices, or locations.",
        },
    ]);

    const requireLogin = () => {
        if (getAuthToken()) return true;
        const callbackUrl = encodeURIComponent(pathname || "/");
        router.push(`/login?callbackUrl=${callbackUrl}`);
        return false;
    };

    const handleToggleOpen = () => {
        if (!open && !requireLogin()) return;
        setOpen((prev) => !prev);
    };

    const sendMessage = async (text) => {
        if (!requireLogin()) return;

        const trimmed = String(text || "").trim();
        if (!trimmed || sending) return;

        setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
        setInput("");
        setSending(true);

        try {
            const res = await fetch(`${API_BASE}/ai/chat`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders(),
                },
                credentials: "include",
                body: JSON.stringify({ message: trimmed }),
            });

            if (res.status === 401) {
                requireLogin();
                return;
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.message || data.error || "Could not get AI response.");
            }

            setMessages((prev) => [
                ...prev,
                { role: "assistant", text: data.reply || "No response received." },
            ]);
        } catch (err) {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text:
                        err instanceof Error
                            ? err.message
                            : "Something went wrong while contacting AI Assistant.",
                },
            ]);
        } finally {
            setSending(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        sendMessage(input);
    };

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {open && (
                <div className="mb-3 flex h-[480px] w-[350px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl">
                    <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                                <h3 className="text-sm font-semibold tracking-wide">
                                    Bechedaw Assistant
                                </h3>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">
                                Grounded in live marketplace listings
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="rounded-lg px-2 py-1 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
                        >
                            Close
                        </button>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"
                                    }`}
                            >
                                <div
                                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${msg.role === "user"
                                        ? "bg-slate-900 text-white"
                                        : "border border-slate-200/80 bg-white text-slate-800"
                                        }`}
                                >
                                    {msg.text}
                                </div>
                            </div>
                        ))}

                        {sending && (
                            <div className="flex justify-start">
                                <div className="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs text-slate-500">
                                    Searching listings...
                                </div>
                            </div>
                        )}

                        {messages.length === 1 && !sending && (
                            <div className="pt-2">
                                <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                                    Quick prompts
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {STARTER_PROMPTS.map((prompt) => (
                                        <button
                                            key={prompt}
                                            type="button"
                                            onClick={() => sendMessage(prompt)}
                                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[11px] text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="flex items-center gap-2 border-t border-slate-200/80 bg-white p-3"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about listings..."
                            disabled={sending}
                            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white"
                        />
                        <button
                            type="submit"
                            disabled={sending || !input.trim()}
                            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                            Send
                        </button>
                    </form>
                </div>
            )}

            <button
                type="button"
                onClick={handleToggleOpen}
                className="flex items-center gap-2.5 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-slate-800"
            >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span>{open ? "Hide Assistant" : "Ask AI"}</span>
            </button>
        </div>
    );
}

export default function AiChatWidget() {
    return (
        <Suspense fallback={null}>
            <AiChatWidgetContent />
        </Suspense>
    );
}