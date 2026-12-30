"use client";

export function InlineSpinner({ label = "Processing..." }) {
    return (
        <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <span>{label}</span>
        </span>
    );
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
    return (
        <div className="animate-pulse space-y-3 p-5">
            {Array.from({ length: rows }).map((_, r) => (
                <div
                    key={r}
                    className="grid gap-3"
                    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                >
                    {Array.from({ length: cols }).map((__, c) => (
                        <div key={c} className="h-5 rounded-lg bg-slate-200/80" />
                    ))}
                </div>
            ))}
        </div>
    );
}