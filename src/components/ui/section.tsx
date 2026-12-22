import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Surface = "ink" | "paper" | "wash" | "sun" | "brand";

export function Section({
  surface,
  sheet = true,
  id,
  labelledBy,
  className,
  children,
}: {
  surface: Surface;
  /** Overlap the previous section with a rounded top edge. Off for the first section. */
  sheet?: boolean;
  id?: string;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}) {
  const dark = surface === "ink" || surface === "brand"; // always-dark surfaces
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-surface={surface}
      data-sheet={sheet ? "" : undefined}
      className={cn("pf-root relative isolate", dark && "dark", className)}
      style={{ contain: "layout paint style" } as CSSProperties}
    >
      {children}
    </section>
  );
}