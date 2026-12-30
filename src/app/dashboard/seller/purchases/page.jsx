"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SellerPurchasesRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace("/dashboard/user/orders");
    }, [router]);

    return (
        <div className="flex min-h-[50vh] items-center justify-center bg-slate-50 px-4 text-sm font-medium text-slate-600">
            Redirecting to your purchases...
        </div>
    );
}