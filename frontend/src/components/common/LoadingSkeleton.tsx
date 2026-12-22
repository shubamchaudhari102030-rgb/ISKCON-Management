export function PageLoadingSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading content"
    >
      <div className="space-y-2">
        <div className="skeleton-shimmer h-7 w-56 rounded-lg" />
        <div className="skeleton-shimmer h-4 w-80 rounded-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card-elevated space-y-3 p-5">
            <div className="skeleton-shimmer h-4 w-28 rounded" />
            <div className="skeleton-shimmer h-8 w-20 rounded" />
            <div className="skeleton-shimmer h-3 w-full rounded" />
          </div>
        ))}
      </div>
      <div className="card-elevated space-y-4 p-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton-shimmer h-12 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function CardListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="card-elevated space-y-3 p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="skeleton-shimmer h-5 w-36 rounded-md" />
            <div className="skeleton-shimmer h-6 w-24 rounded-full" />
          </div>
          <div className="skeleton-shimmer h-4 w-3/4 rounded" />
          <div className="skeleton-shimmer h-4 w-1/2 rounded" />
        </div>
      ))}
    </div>
  );
}
