"use client";
// Shared dashboard primitives — all colour from globals.css tokens.
import type { ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-2xl">
        <p className="pf-eyebrow">{eyebrow}</p>
        <h1 className="mt-1.5 font-display text-[clamp(1.35rem,1.1rem+1.1vw,1.85rem)] font-semibold leading-tight tracking-tight text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Staggered entrance; collapses under prefers-reduced-motion. */
export function Reveal({
  children,
  i = 0,
  className,
}: {
  children: ReactNode;
  i?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 280,
        damping: 30,
        delay: reduce ? 0 : i * 0.045,
      }}
    >
      {children}
    </motion.div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-card p-[clamp(1rem,1.5vw,1.25rem)]",
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-3.5 flex items-center justify-between gap-3">
          {title && (
            <h2 className="font-display text-sm font-semibold tracking-tight text-foreground">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: string;
  hint?: string;
  loading?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-3.5 transition-colors hover:border-ring/30">
      <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {loading ? (
        <div className="mt-2.5 h-7 w-16 animate-pulse rounded-md bg-secondary" />
      ) : (
        <p className="mt-1.5 font-display text-[clamp(1.35rem,2vw,1.65rem)] font-semibold leading-none tracking-tight tabular-nums text-foreground">
          {value}
        </p>
      )}
      {hint && (
        <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function ActionTile({
  href,
  label,
  hint,
  icon: Icon,
  ready = true,
}: {
  href: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  ready?: boolean;
}) {
  const body = (
    <>
      <span className="grid size-9 place-items-center rounded-lg bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="size-4" />
      </span>
      <span className="mt-2.5 block text-sm font-semibold text-foreground">{label}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">
        {ready ? hint : "Coming soon"}
      </span>
      {ready && (
        <ArrowUpRight
          className="absolute right-3 top-3 size-3.5 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
          aria-hidden
        />
      )}
    </>
  );
  const cls =
    "group relative block rounded-xl border border-border bg-card p-3.5 outline-none transition-all";
  return ready ? (
    <Link
      href={href}
      className={cn(
        cls,
        "hover:-translate-y-0.5 hover:border-ring/40 focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0",
      )}
    >
      {body}
    </Link>
  ) : (
    <div aria-disabled="true" className={cn(cls, "cursor-not-allowed opacity-55")}>
      {body}
    </div>
  );
}

export function ProgressRing({ value, size = 72 }: { value: number; size?: number }) {
  const v = Math.min(100, Math.max(0, value));
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.round(v)} percent complete`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--secondary)"
          strokeWidth="5"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <span className="absolute font-display text-sm font-semibold tabular-nums">
        {Math.round(v)}%
      </span>
    </div>
  );
}
