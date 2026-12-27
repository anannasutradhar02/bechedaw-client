"use client";

import { useEffect, useRef, useState } from "react";

export default function AiAssistantWidget() {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            content: "হ্যালো! Bechedaw-এর প্রোডাক্ট বা বাজেট নিয়ে প্রশ্ন করতে পারেন।",
        },
    ]);
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, open]);

    async function handleSend(e) {
        e.preventDefault();
        const text = input.trim();
        if (!text || loading) return;

        const nextMessages = [...messages, { role: "user", content: text }];
        setMessages(nextMessages);
        setInput("");
        setLoading(true);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt: text, messages: nextMessages.slice(-8) }),
            });

            const data = await res.json().catch(() => ({}));
            const reply =
                data.reply || data.error || "এই মুহূর্তে উত্তর আনা যাচ্ছে না।";

            setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
        } catch {
            setMessages((prev) => [
                ...prev,
                { role: "assistant", content: "নেটওয়ার্ক বা সার্ভার সমস্যা হয়েছে।" },
            ]);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {open ? (
                <div className="w-80 sm:w-96 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between bg-black px-4 py-3 text-white">
                        <span className="text-sm font-semibold">AI Shopping Assistant</span>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-xs text-gray-300 hover:text-white"
                        >
                            Close
                        </button>
                    </div>

                    <div className="max-h-72 space-y-3 overflow-y-auto p-4 text-sm">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                className={`whitespace-pre-wrap rounded-xl px-3 py-2 ${msg.role === "user"
                                    ? "ml-8 bg-black text-white"
                                    : "mr-8 bg-gray-100 text-gray-900"
                                    }`}
                            >
                                {msg.content}
                            </div>
                        ))}
                        {loading ? <p className="text-xs text-gray-500">Thinking...</p> : null}
                        <div ref={bottomRef} />
                    </div>

                    <form onSubmit={handleSend} className="flex gap-2 border-t p-3">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="প্রশ্ন লিখুন..."
                            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-lg bg-black px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                            Send
                        </button>
                    </form>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="rounded-full bg-black px-5 py-3 text-sm font-medium text-white shadow-lg hover:bg-gray-800"
                >
                    AI Assistant
                </button>
            )}
        </div>
    );
}