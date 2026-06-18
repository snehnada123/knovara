export function NoteSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="skeleton-pulse border border-[var(--color-border)] p-4"
          style={{ animationDelay: `${i * 80}ms` }}
        >
          <div className="mb-3 h-4 w-2/3 bg-[var(--color-border)]" />
          <div className="mb-2 h-3 w-full bg-[var(--color-border)]" />
          <div className="h-3 w-4/5 bg-[var(--color-border)]" />
        </div>
      ))}
    </div>
  );
}