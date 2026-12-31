import React from "react";

export function SkeletonBlock({ className = "" }) {
  return <div aria-hidden="true" className={`fd-skeleton ${className}`} />;
}

export function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="fd-card p-4 space-y-3">
          <SkeletonBlock className="h-3 w-20" />
          <SkeletonBlock className="h-7 w-16" />
          <SkeletonBlock className="h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <KpiStripSkeleton />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="fd-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-4 w-44" />
            <SkeletonBlock className="h-6 w-24" />
          </div>
          <SkeletonBlock className="h-56 w-full" />
        </div>
        <div className="fd-card p-5 space-y-5">
          <SkeletonBlock className="h-4 w-40" />
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-32" />
            <SkeletonBlock className="h-2.5 w-full" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-32" />
            <SkeletonBlock className="h-2.5 w-full" />
          </div>
          <SkeletonBlock className="h-10 w-full" />
        </div>
      </div>
      <TableSkeleton rows={6} />
    </div>
  );
}

export function TableSkeleton({ rows = 8 }) {
  return (
    <div className="fd-card overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <SkeletonBlock className="h-3 w-36" />
        <SkeletonBlock className="h-3 w-20" />
      </div>
      <div className="divide-y divide-white/5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-4 py-3.5 flex items-center gap-4">
            <SkeletonBlock className="h-3 w-10 shrink-0" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-3.5 w-4/5" />
              <SkeletonBlock className="h-2.5 w-28" />
            </div>
            <SkeletonBlock className="h-5 w-12 shrink-0 hidden sm:block" />
            <SkeletonBlock className="h-4 w-20 shrink-0" />
            <SkeletonBlock className="h-5 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
