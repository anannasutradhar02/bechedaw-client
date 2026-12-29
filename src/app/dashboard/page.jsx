"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-client";

export default function DashboardRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        let active = true;

        async function redirectByRole() {
            const user = await getCurrentUser();
            if (!active) return;

            if (!user) {
                router.replace("/login");
                return;
            }

            router.replace(
                user.role === "seller" ? "/dashboard/seller" : "/dashboard/buyer"
            );
        }

        redirectByRole();
        return () => {
            active = false;
        };
    }, [router]);

    return (
        <main className="mx-auto max-w-md px-4 py-16 text-center text-sm text-gray-600">
            Redirecting to your dashboard...
        </main>
    );
}