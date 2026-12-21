// src/components/catalog/CatalogState.tsx
import type { ReactNode } from "react";
import { BookOpen } from "lucide-react";

export function CatalogState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-border/80 bg-card/50 px-6 py-16 text-center">
      <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-col items-center">
        <div className="mb-5 grid size-12 place-items-center rounded-lg border border-border bg-background text-(--pf-accent) shadow-2xs">
          <BookOpen className="size-5" aria-hidden />
        </div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

/** Mirrors the concentric CourseCard geometry 1:1 so layout shift (CLS) is zero. */
export function CatalogSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      aria-label="Loading catalogue"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-2 motion-safe:animate-pulse"
        >
          {/* Course card thumbnail ratio */}
          <div className="aspect-[16/10] rounded-lg bg-secondary/80" />

          {/* Content Skeleton */}
          <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-4 sm:px-3">
            {/* Programme eyebrow */}
            <div className="h-3.5 w-24 rounded-xs bg-secondary" />
            {/* Course title */}
            <div className="mt-2.5 h-5 w-4/5 rounded-xs bg-secondary" />
            {/* Description lines */}
            <div className="mt-3 space-y-2">
              <div className="h-3.5 w-full rounded-xs bg-secondary/70" />
              <div className="h-3.5 w-3/4 rounded-xs bg-secondary/70" />
            </div>

            {/* Metadata row */}
            <div className="mt-4 flex gap-4">
              <div className="h-3.5 w-16 rounded-xs bg-secondary/70" />
              <div className="h-3.5 w-20 rounded-xs bg-secondary/70" />
            </div>

            {/* Pricing & Action Footer Skeleton */}
            <div className="mt-auto pt-5">
              <div className="border-t border-border/80 pt-4">
                <div className="mb-3 flex gap-1.5">
                  <div className="h-6 w-16 rounded-md bg-secondary/80" />
                  <div className="h-6 w-16 rounded-md bg-secondary/50" />
                </div>
                <div className="flex items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="h-6 w-24 rounded-xs bg-secondary" />
                    <div className="h-3 w-20 rounded-xs bg-secondary/70" />
                  </div>
                  <div className="h-4 w-20 rounded-xs bg-secondary" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
