import { Suspense } from "react";

import MealsView from "@/components/MealsView";

function MealsSkeleton() {
  return (
    <div className="space-y-3 pt-2">
      <div className="h-9 w-32 animate-pulse rounded-xl bg-surface/60" />
      <div className="h-16 animate-pulse rounded-3xl border border-line bg-surface/60" />
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-40 animate-pulse rounded-3xl border border-line bg-surface/60"
        />
      ))}
    </div>
  );
}

export default function MealsPage() {
  return (
    <Suspense fallback={<MealsSkeleton />}>
      <MealsView />
    </Suspense>
  );
}
