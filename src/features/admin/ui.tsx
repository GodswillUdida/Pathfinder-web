"use client";

import { useEffect, useId, useState, type Ref } from "react";
import { Search, X } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ApiList<T> = {
  success: boolean;
  message?: string;
  data?: T[];
  meta?: {
    total?: number;
    page?: number;
    pages?: number;
    hasMore?: boolean;
    offset?: number;
    limit?: number;
    pagination?: { total?: number };
  };
};

export function ErrorMessage({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/[0.04] px-3 py-2.5 text-sm leading-5 text-destructive"
    >
      {message}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

/** Loading placeholder. Decorative: pair it with a visually hidden status message. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)}
    />
  );
}

const controlBase =
  "rounded-md border border-input bg-background px-3 text-sm font-normal outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-60";

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={`${id}-error`} className="text-xs leading-5 text-destructive">
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="text-xs leading-5 text-muted-foreground">
        {hint}
      </p>
    );
  }
  return null;
}

export function Field({
  label,
  hint,
  error,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn("h-10 min-w-0", controlBase)}
      />
      <FieldMessage id={inputId} error={error} hint={hint} />
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  className,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <textarea
        {...props}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn("min-h-[5rem] py-2", controlBase)}
      />
      <FieldMessage id={inputId} error={error} hint={hint} />
    </div>
  );
}

export function ActionButton({
  children,
  onClick,
  disabled,
  variant = "default",
  type = "button",
  className,
  ...rest
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "default" | "danger" | "primary";
  type?: "button" | "submit" | "reset";
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const base =
    "inline-flex min-h-9 items-center justify-center rounded-md px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60";
  const variants = {
    default: "border border-border bg-background text-foreground hover:bg-muted/60 active:bg-muted",
    danger: "border border-destructive/30 bg-background text-destructive hover:bg-destructive/5 active:bg-destructive/10",
    primary: "border border-transparent bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(base, variants[variant], className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
}) {
  const tones = {
    neutral: "border-border text-muted-foreground",
    success: "border-success/40 bg-success/10 text-success",
    warning: "border-warning/40 bg-warning/15 text-warning-foreground",
    danger: "border-destructive/30 bg-destructive/5 text-destructive",
    info: "border-info/30 bg-info/10 text-info",
  };
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize tracking-[0.01em]",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function ListRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <article
      className={cn(
        "flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      {children}
    </article>
  );
}

export function PaginationBar({
  offset,
  pageSize,
  total,
  hasMore,
  isFetching,
  onPrev,
  onNext,
}: {
  offset: number;
  pageSize: number;
  total?: number | string;
  hasMore?: boolean;
  isFetching?: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const show = hasMore || offset > 0;
  if (!show) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
      <p className="text-xs text-muted-foreground">
        Showing {offset + 1}–
        {offset +
          (typeof total === "number"
            ? Math.min(pageSize, Math.max(0, total - offset))
            : pageSize)}{" "}
        of {total ?? "—"}
      </p>
      <div className="flex gap-2">
        <ActionButton disabled={offset <= 0 || isFetching} onClick={onPrev}>
          Previous
        </ActionButton>
        <ActionButton disabled={!hasMore || isFetching} onClick={onNext}>
          Next
        </ActionButton>
      </div>
    </div>
  );
}

export function PrimarySubmit({
  pending,
  children,
  disabled,
}: {
  pending?: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saving…" : children}
    </button>
  );
}

/**
 * Debounced search whose input is remounted when the URL value changes.
 * This keeps browser back/forward navigation in sync without effect-driven setState.
 */
export function DebouncedSearchInput({
  value,
  onSearch,
  placeholder,
  label,
  maxLength = 100,
  inputRef,
}: {
  value: string;
  onSearch: (value: string) => void;
  placeholder: string;
  label: string;
  maxLength?: number;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [input, setInput] = useState(value);
  const debounced = useDebouncedValue(input, 250).trim();

  useEffect(() => {
    if (debounced !== value) onSearch(debounced);
  }, [debounced, value, onSearch]);

  useEffect(() => {
    const syncFromHistory = () => {
      setInput(new URLSearchParams(window.location.search).get("q") ?? "");
    };
    window.addEventListener("popstate", syncFromHistory);
    return () => window.removeEventListener("popstate", syncFromHistory);
  }, []);

  return (
    <div className="relative sm:w-72">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        maxLength={maxLength}
        aria-label={label}
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full min-w-0 rounded-md border border-input bg-background pl-9 pr-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      />
      {input ? (
        <button
          type="button"
          onClick={() => setInput("")}
          aria-label={`Clear ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" aria-hidden="true"/>
        </button>
      ) : null}
    </div>
  );
}
