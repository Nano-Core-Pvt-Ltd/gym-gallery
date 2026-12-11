import { Suspense } from "react";

import BodyView from "@/components/BodyView";

function BodySkeleton() {
  return (
    <div className="space-y-4 pt-2">
      <div className="h-9 w-40 animate-pulse rounded-xl bg-surface/60" />
      <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface/60" />
      <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface/60" />
    </div>
  );
}

export default function BodyPage() {
  return (
    <Suspense fallback={<BodySkeleton />}>
      <BodyView />
    </Suspense>
  );
}
