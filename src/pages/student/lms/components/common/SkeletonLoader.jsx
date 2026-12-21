export function SkeletonBlock({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse bg-slate-200/80 rounded-lg ${className}`} />;
}

export function CardGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="lms-card p-5 space-y-4">
          <SkeletonBlock className="h-36 w-full rounded-xl" />
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-2/3" />
          <div className="flex justify-between pt-2">
            <SkeletonBlock className="h-8 w-24 rounded-xl" />
            <SkeletonBlock className="h-8 w-28 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBlock className="h-32 w-full rounded-2xl" />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SkeletonBlock className="h-72 lg:col-span-2 rounded-2xl" />
        <SkeletonBlock className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
