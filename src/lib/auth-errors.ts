// src/lib/auth-errors.ts

export type AuthErrorKind =
  | "network"
  | "server"
  | "validation"
  | "conflict"      // email already exists
  | "rate-limit"
  | "unverified"
  | "credentials"
  | "generic";

export interface AuthError {
  kind: AuthErrorKind;
  title: string;
  message: string;
  action?: { label: string; href: string };
}

export function normaliseAuthError(err: unknown): AuthError {
  const raw = err instanceof Error ? err.message : String(err);
  const record =
    typeof err === "object" && err !== null
      ? (err as Record<string, unknown>)
      : null;
  const status = record?.status ?? record?.statusCode;
  const isOffline =
    typeof navigator !== "undefined" && navigator.onLine === false;
  const isTimeout = /timed?\s*out|timeout|aborted due to timeout/i.test(raw);

  // A status-0 ApiError or fetch TypeError means the request did not receive
  // an HTTP response. It does not prove the user's device is offline.
  if (
    status === 0 ||
    (err instanceof TypeError && /fetch|network|load failed/i.test(raw))
  ) {
    if (isOffline) {
      return {
        kind: "network",
        title: "You’re offline",
        message: "Your device isn’t connected to the internet. Check your connection and try again.",
      };
    }
    if (isTimeout) {
      return {
        kind: "network",
        title: "The request timed out",
        message: "Pathfinder is taking too long to respond. Please try again shortly.",
      };
    }
    return {
      kind: "network",
      title: "Pathfinder is unavailable",
      message: "We can’t reach the Pathfinder service right now. It may be temporarily unavailable. Please try again shortly.",
    };
  }

  // Gateways and hosting platforms commonly return these when the API is down.
  if ([502, 503, 504].includes(Number(status))) {
    return {
      kind: "server",
      title: "Pathfinder is temporarily unavailable",
      message: "The Pathfinder service isn’t responding right now. Please try again shortly.",
    };
  }

  if (status === 409 || /already exists|email taken/i.test(raw)) {
    return {
      kind: "conflict",
      title: "Email already registered",
      message: "An account with this email already exists. Try signing in instead.",
      action: { label: "Sign in", href: "/login" },
    };
  }

  if (status === 429 || /too many|rate limit/i.test(raw)) {
    return {
      kind: "rate-limit",
      title: "Too many attempts",
      message: "Please wait a few minutes before trying again.",
    };
  }

  if (status === 400 || /validation|invalid/i.test(raw)) {
    return {
      kind: "validation",
      title: "Please check your details",
      message: raw || "Some of the information you entered is invalid.",
    };
  }

  if (/verify|unverified/i.test(raw)) {
    return {
      kind: "unverified",
      title: "Email not verified",
      message: "Please verify your email before continuing.",
      action: { label: "Resend verification", href: "/verify-email" },
    };
  }

  // Raw HTML / "Cannot POST" responses are not useful to expose to users.
  if (
    raw.includes("<!DOCTYPE") ||
    raw.includes("Cannot POST") ||
    raw.includes("Cannot GET") ||
    raw.includes("<html")
  ) {
    return {
      kind: "server",
      title: "Something went wrong on our side",
      message: "Please try again in a moment. If it keeps happening, contact support.",
    };
  }

  return {
    kind: "generic",
    title: "Couldn’t complete your request",
    message: raw.length < 120 && !raw.includes("<") ? raw : "An unexpected error occurred. Please try again.",
  };
}
