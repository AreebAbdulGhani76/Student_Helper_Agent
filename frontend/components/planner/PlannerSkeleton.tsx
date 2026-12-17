"use client";

import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function PlannerSkeleton() {
  return (
    <div
      aria-label="Loading study plan"
      className="rounded-2xl border border-border/70 bg-card/75 backdrop-blur-xl p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-40" />
        </div>
        <Skeleton className="h-3 w-full sm:w-56 rounded-full" />
      </div>

      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((idx) => (
          <div key={idx} className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-full shrink-0" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ))}
      </div>

      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>
  );
}
