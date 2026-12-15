interface SkeletonProps {
  className?: string;
}

export function SkeletonBox({ className = '' }: SkeletonProps) {
  return (
    <div
      className={`bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl animate-pulse ${className}`}
      aria-hidden="true"
    />
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonBox key={idx} className="h-40" />
      ))}
    </div>
  );
}

export function HomeSectionSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBox className="h-64" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <SkeletonBox key={idx} className="h-32" />
        ))}
      </div>
      <SkeletonBox className="h-72" />
    </div>
  );
}
