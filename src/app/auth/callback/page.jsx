"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser, saveAuthSession } from "@/lib/auth";

function AuthCallbackContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function finishAuth() {
            const token =
                searchParams.get("token") || searchParams.get("accessToken");
            const errParam = searchParams.get("error");

            if (errParam) {
                if (active) setError(errParam);
                return;
            }

            if (token) {
                saveAuthSession(token, null);
            }

            const user = await getCurrentUser();
            if (!active) return;

            if (!user && !token) {
                setError("Google login session could not be verified.");
                return;
            }

            const target =
                user?.role === "seller" ? "/dashboard/seller" : "/dashboard/buyer";
            router.replace(target);
            router.refresh();
        }

        finishAuth();
        return () => {
            active = false;
        };
    }, [router, searchParams]);

    return (
        <main className="mx-auto max-w-md px-4 py-16 text-center">
            <div className="rounded-xl border bg-white p-6 shadow-sm space-y-3">
                {error ? (
                    <>
                        <h1 className="text-lg font-semibold text-red-600">Login Failed</h1>
                        <p className="text-sm text-gray-600">{error}</p>
                    </>
                ) : (
                    <>
                        <h1 className="text-lg font-semibold">Signing you in...</h1>
                        <p className="text-sm text-gray-600">
                            Syncing your Bechedaw session.
                        </p>
                    </>
                )}
            </div>
        </main>
    );
}

export default function AuthCallbackPage() {
    return (
        <Suspense fallback={<div className="p-12 text-center text-sm">Loading...</div>}>
            <AuthCallbackContent />
        </Suspense>
    );
}