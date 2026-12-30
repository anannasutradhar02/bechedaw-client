import { TableSkeleton } from "@/components/LoadingSkeleton";

export default function Loading() {
    return (
        <main className="mx-auto max-w-6xl px-4 py-10">
            <div className="animate-pulse space-y-6">
                <div className="h-8 w-56 rounded-2xl bg-slate-200" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-28 rounded-3xl bg-slate-200/80" />
                    ))}
                </div>
                <div className="rounded-3xl border border-slate-200/80 bg-white">
                    <TableSkeleton rows={6} cols={4} />
                </div>
            </div>
        </main>
    );
}