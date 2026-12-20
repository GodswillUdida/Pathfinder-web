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
    <div className="flex min-h-72 flex-col items-center justify-center border-y border-border px-6 py-16 text-center">
      <div role="status" aria-live="polite" aria-atomic="true">
        <div className="mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
          <BookOpen className="size-5" aria-hidden />
        </div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Mirrors the real card geometry so the layout does not jump when data arrives. */
export function CatalogSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      aria-label="Loading catalogue"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="border-b border-border py-6 motion-safe:animate-pulse">
          <div className="aspect-[16/9] rounded-lg bg-secondary" />
          <div className="mt-4 h-5 w-24 rounded-full bg-secondary" />
          <div className="mt-3 h-5 w-3/4 rounded bg-secondary" />
          <div className="mt-3 h-3 w-full rounded bg-secondary" />
          <div className="mt-2 h-3 w-4/5 rounded bg-secondary" />
          <div className="mt-6 h-px w-full bg-border" />
          <div className="mt-4 flex justify-between">
            <div className="h-8 w-28 rounded bg-secondary" />
            <div className="h-5 w-16 rounded bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  );
}