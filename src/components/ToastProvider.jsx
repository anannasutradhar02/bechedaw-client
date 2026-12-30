"use client";

import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const showToast = useCallback((message, type = "info") => {
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 3800);
    }, []);

    const value = {
        showToast,
        success: (msg) => showToast(msg, "success"),
        error: (msg) => showToast(msg, "error"),
        info: (msg) => showToast(msg, "info"),
    };

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="pointer-events-none fixed bottom-5 left-5 z-[60] flex max-w-sm flex-col gap-2">
                {toasts.map((t) => {
                    const style =
                        t.type === "success"
                            ? "border-emerald-200 bg-emerald-900 text-white"
                            : t.type === "error"
                                ? "border-rose-200 bg-rose-900 text-white"
                                : "border-slate-200 bg-slate-900 text-white";

                    return (
                        <div
                            key={t.id}
                            className={`rounded-2xl border px-4 py-3 text-xs font-medium shadow-xl ${style}`}
                        >
                            {t.message}
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        return {
            showToast: () => { },
            success: () => { },
            error: () => { },
            info: () => { },
        };
    }
    return ctx;
}