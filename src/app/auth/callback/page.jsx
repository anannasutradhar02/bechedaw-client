"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser, saveAuthSession } from "@/lib/auth-client";

function AuthCallbackContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [statusMessage, setStatusMessage] = useState("Completing sign-in...");

    useEffect(() => {
        let active = true;

        async function completeAuth() {
            try {
                const token = searchParams.get("token");
                const nextPath = searchParams.get("next") || "/dashboard";

                if (token) {
                    saveAuthSession(token);
                }

                const user = await getCurrentUser();
                if (!active) return;

                if (!user) {
                    router.replace("/login");
                    return;
                }

                if (nextPath && nextPath.startsWith("/") && nextPath !== "/dashboard") {
                    router.replace(nextPath);
                    return;
                }

                router.replace(
                    user.role === "seller" ? "/dashboard/seller" : "/dashboard/buyer"
                );
            } catch {
                if (!active) return;
                setStatusMessage("Sign-in verification failed. Redirecting to login...");
                router.replace("/login");
            }
        }

        completeAuth();
        return () => {
            active = false;
        };
    }, [router, searchParams]);

    return (
        <main className="mx-auto max-w-md px-4 py-16 text-center text-sm text-gray-600">
            {statusMessage}
        </main>
    );
}

export default function AuthCallbackPage() {
    return (
        <Suspense
            fallback={
                <main className="mx-auto max-w-md px-4 py-16 text-center text-sm text-gray-600">
                    Loading authentication callback...
                </main>
            }
        >
            <AuthCallbackContent />
        </Suspense>
    );
}