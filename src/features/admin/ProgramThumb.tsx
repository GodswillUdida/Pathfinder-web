"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Decorative thumbnail: the programme title always sits next to it, so alt is empty.
 * Falls back to a monogram when there is no image or it fails to load.
 * Plain <img> on purpose: admins paste arbitrary hosts that next/image would reject.
 */
export function ProgramThumb({
  title,
  image,
  className,
}: {
  title: string;
  image: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!image || failed) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md border border-border bg-muted text-sm font-semibold text-muted-foreground",
          className,
        )}
      >
        {title.trim().charAt(0).toUpperCase() || "P"}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("shrink-0 rounded-md border border-border bg-muted object-cover", className)}
    />
  );
}