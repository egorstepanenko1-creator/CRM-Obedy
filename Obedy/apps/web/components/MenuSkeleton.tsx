"use client";

export function MenuSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-24 rounded bg-brand-soft/60" />
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {[1, 2].map((j) => (
              <div key={j} className="h-16 rounded-2xl bg-brand-surface" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
