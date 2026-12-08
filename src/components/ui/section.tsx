// src/components/ui/section.tsx
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Pathfinder's own layout primitive (there is NO shadcn "section").
 * It switches on the `data-surface` rules in globals.css (section 9):
 *
 *   ink    immersive navy bookend (always dark): hero, footer
 *   paper  airy reading canvas
 *   wash   brand-tinted band that separates content
 *   sun    warm, human sections; follows the accent hue
 *   brand  saturated colour band (always saturated): the main CTA
 */
export type Surface = "ink" | "paper" | "wash" | "sun" | "brand";

interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  surface?: Surface;
  /** id of the heading that names this section (landmark label for screen readers). */
  labelledBy?: string;
  /** Slides over the previous section with a rounded "stacked sheet" top edge. */
  sheet?: boolean;
  children: ReactNode;
}

export function Section({
  surface = "paper",
  labelledBy,
  sheet = false,
  className,
  children,
  ...rest
}: SectionProps) {
  // ink + brand are permanently dark/saturated, so light-on-dark variants
  // (dark:*) must apply inside them regardless of the site theme.
  const alwaysDark = surface === "ink" || surface === "brand";

  return (
    <section
      data-surface={surface}
      data-sheet={sheet ? "" : undefined}
      aria-labelledby={labelledBy}
      className={cn("pf-root", alwaysDark && "dark", className)}
      {...rest}
    >
      {children}
    </section>
  );
}