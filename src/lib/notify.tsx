// src/lib/notify.tsx
"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  PfToast,
  type ToastAction,
  type ToastVariant,
} from "@/components/feedback/PfToast";
import { ApiError } from "@/lib/api/errors";

/* -------------------------------------------------------------------------- */
/*  Core                                                                      */
/* -------------------------------------------------------------------------- */

export interface NotifyOptions {
  description?: ReactNode;
  action?: ToastAction;
  cancel?: ToastAction;
  /** ms. Pass Infinity for a sticky toast. */
  duration?: number;
  /**
   * Same id → existing toast is UPDATED IN PLACE.
   * Defaults to `${variant}:${title}`.
   * Pass `dedupe: false` to always stack.
   */
  id?: string | number;
  dedupe?: boolean;
}

type ToastId = string | number;

const BASE_MS: Record<ToastVariant, number> = {
  success: 4000,
  info: 5000,
  neutral: 4000,
  warning: 6500,
  error: 7000,
  loading: Infinity,
};

let nonceCounter = 0;

function show(
  variant: ToastVariant,
  title: string,
  opts: NotifyOptions = {},
): ToastId {
  const hasActions = !!(opts.action || opts.cancel);
  const duration =
    variant === "loading"
      ? Infinity
      : (opts.duration ?? Math.max(BASE_MS[variant], hasActions ? 8000 : 0));

  const id =
    opts.id ?? (opts.dedupe === false ? undefined : `${variant}:${title}`);

  const nonce = ++nonceCounter;

  return toast.custom(
    (tid) => (
      <PfToast
        variant={variant}
        title={title}
        description={opts.description}
        action={opts.action}
        cancel={opts.cancel}
        duration={duration}
        nonce={nonce}
        onDismiss={() => toast.dismiss(tid)}
      />
    ),
    { id, duration },
  );
}

/* -------------------------------------------------------------------------- */
/*  Error translation                                                         */
/* -------------------------------------------------------------------------- */

interface Described {
  title: string;
  description?: string;
  retryable: boolean;
}

function firstFieldError(err: ApiError): string | undefined {
  const all = Object.values(err.fieldErrors ?? {}).flat();
  return all[0];
}

function describeError(err: unknown, fallback: string): Described {
  if (err instanceof ApiError) {
    if (err.isNetworkError) {
      return {
        title: "You appear to be offline",
        description: "Check your connection and try again.",
        retryable: true,
      };
    }
    if (err.isUnauthorized) {
      return {
        title: "Please sign in again",
        description: "Your session has ended.",
        retryable: false,
      };
    }
    if (err.isForbidden) {
      return {
        title: "You don't have access to that",
        description: err.message || undefined,
        retryable: false,
      };
    }
    if (err.isValidationError) {
      return {
        title: "Please check your details",
        description: firstFieldError(err) ?? err.message,
        retryable: false,
      };
    }
    if (err.isServerError) {
      return {
        title: "Something went wrong on our side",
        description: "Please try again in a moment.",
        retryable: true,
      };
    }
    return { title: err.message || fallback, retryable: false };
  }
  if (err instanceof Error && err.message) {
    return { title: err.message, retryable: false };
  }
  return { title: fallback, retryable: false };
}

export interface ErrorToastOptions {
  title?: string;
  fallback?: string;
  retry?: () => void;
  id?: ToastId;
}

function fromError(err: unknown, o: ErrorToastOptions = {}): ToastId {
  const d = describeError(err, o.fallback ?? "Something went wrong");
  const title = o.title ?? d.title;
  const description = o.title ? (d.description ?? d.title) : d.description;
  return show("error", title, {
    description,
    id: o.id,
    action:
      o.retry && d.retryable
        ? { label: "Try again", onClick: o.retry }
        : undefined,
  });
}

/* -------------------------------------------------------------------------- */
/*  Promise: loading → success | error, morphing in place                     */
/* -------------------------------------------------------------------------- */

interface PromiseMessages<T> {
  loading: string;
  success: string | ((value: T) => string);
  error?: string;
  successDescription?: ReactNode;
  id?: ToastId;
  retry?: () => void;
}

async function promise<T>(
  work: Promise<T> | (() => Promise<T>),
  m: PromiseMessages<T>,
): Promise<T> {
  const id = m.id ?? `promise:${m.loading}`;
  show("loading", m.loading, { id });
  try {
    const value = await (typeof work === "function" ? work() : work);
    show("success", typeof m.success === "function" ? m.success(value) : m.success, {
      id,
      description: m.successDescription,
    });
    return value;
  } catch (err) {
    fromError(err, { id, title: m.error, retry: m.retry });
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/*  Public API                                                                */
/* -------------------------------------------------------------------------- */

export const notify = {
  success: (title: string, o?: NotifyOptions) => show("success", title, o),
  error: (title: string, o?: NotifyOptions) => show("error", title, o),
  warning: (title: string, o?: NotifyOptions) => show("warning", title, o),
  info: (title: string, o?: NotifyOptions) => show("info", title, o),
  message: (title: string, o?: NotifyOptions) => show("neutral", title, o),
  loading: (title: string, o?: NotifyOptions) => show("loading", title, o),
  fromError,
  promise,
  dismiss: (id?: ToastId) => toast.dismiss(id),
};