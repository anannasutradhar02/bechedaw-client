import { Suspense } from "react";
import ListingsSection from "@/components/ListingsSection";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-base-200 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <Suspense
          fallback={
            <div className="rounded-xl border bg-base-100 p-8 text-center">
              Loading listings...
            </div>
          }
        >
          <ListingsSection />
        </Suspense>
      </div>
    </main>
  );
}