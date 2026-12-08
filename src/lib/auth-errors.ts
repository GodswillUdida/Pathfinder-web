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
  // 1. Network / offline
  if (err instanceof TypeError && err.message.includes("fetch")) {
    return {
      kind: "network",
      title: "Connection problem",
      message: "We couldn’t reach the server. Check your internet and try again.",
    };
  }

  // 2. Raw HTML or "Cannot POST" style errors (the exact problem you are seeing)
  const raw = err instanceof Error ? err.message : String(err);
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

  // 3. Structured API errors (preferred)
  if (typeof err === "object" && err !== null && "message" in err) {
    const record = err as Record<string, unknown>;
    const message = typeof record.message === "string" ? record.message : raw;
    const msg = message.toLowerCase();
    const status = record.status ?? record.statusCode;

    if (status === 409 || msg.includes("already exists") || msg.includes("email taken")) {
      return {
        kind: "conflict",
        title: "Email already registered",
        message: "An account with this email already exists. Try signing in instead.",
        action: { label: "Sign in", href: "/login" },
      };
    }

    if (status === 429 || msg.includes("too many") || msg.includes("rate limit")) {
      return {
        kind: "rate-limit",
        title: "Too many attempts",
        message: "Please wait a few minutes before trying again.",
      };
    }

    if (status === 400 || msg.includes("validation") || msg.includes("invalid")) {
      return {
        kind: "validation",
        title: "Please check your details",
        message: message || "Some of the information you entered is invalid.",
      };
    }

    if (msg.includes("verify") || msg.includes("unverified")) {
      return {
        kind: "unverified",
        title: "Email not verified",
        message: "Please verify your email before continuing.",
        action: { label: "Resend verification", href: "/verify-email" },
      };
    }
  }

  // 4. Fallback
  return {
    kind: "generic",
    title: "Couldn’t create your account",
    message: raw.length < 120 && !raw.includes("<") ? raw : "An unexpected error occurred. Please try again.",
  };
}