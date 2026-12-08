// src/components/feedback/PfToast.tsx
"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CircleAlert, Info, Loader2, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "loading"
  | "neutral";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface PfToastProps {
  variant: ToastVariant;
  title: string;
  description?: ReactNode;
  action?: ToastAction;
  cancel?: ToastAction;
  /** ms. Infinity / undefined → no timer hairline. */
  duration?: number;
  /** Changes on every (re)show so the hairline restarts when a toast is updated in place. */
  nonce: number;
  onDismiss: () => void;
}

/** Variant → semantic token (defined in globals.css) + screen-reader prefix. */
const TONE: Record<ToastVariant, { color: string; sr: string }> = {
  success: { color: "var(--success)", sr: "Success" },
  error: { color: "var(--destructive)", sr: "Error" },
  warning: { color: "var(--warning)", sr: "Warning" },
  info: { color: "var(--info)", sr: "Info" },
  loading: { color: "var(--primary)", sr: "In progress" },
  neutral: { color: "var(--muted-foreground)", sr: "Notice" },
};

const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover";

function StatusIcon({ variant }: { variant: ToastVariant }) {
  const cls = "size-[18px]";
  switch (variant) {
    case "success":
      // Self-drawing ring + tick (pathLength=1 lets CSS animate any path length)
      return (
        <svg
          viewBox="0 0 24 24"
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <circle className="pf-draw" cx="12" cy="12" r="9.5" pathLength={1} />
          <path
            className="pf-draw pf-draw--late"
            d="M7.5 12.5l3 3 6-6.5"
            pathLength={1}
          />
        </svg>
      );
    case "error":
      return <CircleAlert className={cls} aria-hidden />;
    case "warning":
      return <TriangleAlert className={cls} aria-hidden />;
    case "loading":
      return <Loader2 className={cn(cls, "animate-spin")} aria-hidden />;
    default:
      return <Info className={cls} aria-hidden />;
  }
}

export function PfToast({
  variant,
  title,
  description,
  action,
  cancel,
  duration,
  nonce,
  onDismiss,
}: PfToastProps) {
  // Defensive: an unknown/missing variant degrades to neutral instead of crashing
  const tone = TONE[variant] ?? TONE.neutral;
  const timed =
    variant !== "loading" && duration != null && Number.isFinite(duration);

  // Sonner pauses its timer while the tab is hidden; pause our hairline too.
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <div
      // Errors interrupt (assertive); everything else rides Sonner's polite live region.
      role={variant === "error" ? "alert" : undefined}
      data-paused={paused || undefined}
      style={
        {
          "--tc": tone.color,
          "--pf-toast-ms": `${duration ?? 0}ms`,
        } as CSSProperties
      }
      className={cn(
        "pf-toast group relative w-full overflow-hidden rounded-2xl border border-border",
        "bg-popover/90 text-popover-foreground backdrop-blur-xl",
        "shadow-[0_18px_50px_-12px_color-mix(in_oklch,var(--brand-navy)_45%,transparent)]",
      )}
    >
      <div className="flex items-start gap-3 p-3.5 pr-11">
        <span
          className={cn(
            "mt-px grid size-9 shrink-0 place-items-center rounded-xl",
            "[background:color-mix(in_oklch,var(--tc)_14%,transparent)]",
            // Mixed toward the foreground so amber/green stay readable on light surfaces
            "[color:color-mix(in_oklch,var(--tc)_72%,var(--foreground))]",
          )}
        >
          <StatusIcon variant={variant} />
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="font-display text-[13.5px] font-semibold leading-snug tracking-tight text-foreground">
            <span className="sr-only">{tone.sr}: </span>
            {title}
          </p>

          {description ? (
            <div className="mt-0.5 line-clamp-3 text-[12.5px] leading-relaxed text-muted-foreground">
              {description}
            </div>
          ) : null}

          {action || cancel ? (
            <div className="mt-2.5 flex items-center gap-1.5">
              {action ? (
                <button
                  type="button"
                  onClick={() => {
                    action.onClick();
                    onDismiss();
                  }}
                  className={cn(
                    "h-7 rounded-lg bg-foreground px-2.5 text-xs font-semibold text-background",
                    "transition-transform duration-300 hover:-translate-y-px active:scale-95",
                    SPRING_EASE,
                    FOCUS,
                  )}
                >
                  {action.label}
                </button>
              ) : null}
              {cancel ? (
                <button
                  type="button"
                  onClick={() => {
                    cancel.onClick();
                    onDismiss();
                  }}
                  className={cn(
                    "h-7 rounded-lg px-2 text-xs font-semibold text-muted-foreground",
                    "transition-colors hover:bg-accent hover:text-accent-foreground",
                    FOCUS,
                  )}
                >
                  {cancel.label}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className={cn(
          "absolute right-2 top-2 grid size-7 place-items-center rounded-lg text-muted-foreground",
          "transition-[opacity,background-color,color] duration-200",
          "hover:bg-accent hover:text-accent-foreground",
          // Always visible on touch; revealed on hover/focus for pointer devices
          "opacity-100 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          FOCUS,
        )}
      >
        <X className="size-3.5" aria-hidden />
      </button>

      {timed ? (
        <span
          key={nonce}
          aria-hidden
          className="pf-toast-bar absolute inset-x-0 bottom-0 h-[2px] bg-(--tc)"
        />
      ) : null}
    </div>
  );
}