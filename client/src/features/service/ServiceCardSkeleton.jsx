import React from "react";

const SkeletonLine = ({ className }) => (
  <div className={`rounded bg-ink-100 ${className}`} aria-hidden="true" />
);

export default function ServiceCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-paper-line bg-white"
    >
      <div className="h-36 w-full border-b border-paper-line bg-ink-50" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-3">
          <SkeletonLine className="h-3 w-1/3" />
          <SkeletonLine className="h-4 w-14 rounded-full" />
        </div>
        <SkeletonLine className="mt-3 h-4 w-4/5" />
        <SkeletonLine className="mt-2 h-3 w-full" />
        <SkeletonLine className="mt-1.5 h-3 w-5/6" />
        <SkeletonLine className="mt-3 h-3.5 w-20" />
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-paper-line pt-3">
          <div>
            <SkeletonLine className="h-3 w-10" />
            <SkeletonLine className="mt-1.5 h-5 w-24" />
          </div>
          <div
            className="h-9 w-9 shrink-0 rounded-full border border-paper-line bg-ink-50"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
