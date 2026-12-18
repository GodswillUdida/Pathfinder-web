// src/lib/auth-flow.ts
// Pure helpers shared by the auth screens (login / register / forgot-password).

import { ApiError } from "@/lib/api/errors";
import { defaultWorkspace, normalizeRole, WORKSPACE_HOME } from "@/lib/roles";

/* -------------------------------------------------------------------------- */
/*  Sign-in methods registry                                                  */
/*  Passwordless is a FLAG FLIP away: implement the backend endpoint, set     */
/*  enabled: true, and the switcher appears automatically.                    */
/* -------------------------------------------------------------------------- */

export type AuthMethodId = "password" | "magic" | "passkey";

export const AUTH_METHODS: { id: AuthMethodId; label: string; enabled: boolean }[] = [
  { id: "password", label: "Password", enabled: true },
  // POST /auth/magic-link { email, next }  → emails a one-time sign-in link
  { id: "magic", label: "Email link", enabled: false },
  // WebAuthn: GET /auth/passkey/options → navigator.credentials.get → POST /auth/passkey/verify
  { id: "passkey", label: "Passkey", enabled: false },
];

/** Show not-yet-enabled methods as disabled "Soon" options (a roadmap teaser). */
export const SHOW_UPCOMING_METHODS = false;

/* -------------------------------------------------------------------------- */
/*  Redirects                                                                 */
/* -------------------------------------------------------------------------- */

export const POST_AUTH_KEY = "pf:post-auth";
export const LAST_METHOD_KEY = "pf:last-auth";

const AUTH_PATH = /^\/(login|register|forgot-password|reset-password|verify-email)(\/|\?|#|$)/;

/**
 * Only same-site, relative paths are allowed (blocks open redirects such as
 * "//evil.com", "/\evil.com" or "https://evil.com"), and auth pages are
 * rejected so a bad ?next= can never create a redirect loop.
 */
export function safeRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!/^\/(?![/\\])[^\s\\]*$/.test(raw)) return null;
  if (AUTH_PATH.test(raw)) return null;
  return raw;
}

export function defaultDestination(user: { role?: string } | null | undefined): string {
  const role = normalizeRole(user?.role);
  return WORKSPACE_HOME[defaultWorkspace(role)];
}

/* -------------------------------------------------------------------------- */
/*  "Last used" memory (nudges returning users to the method they used)       */
/* -------------------------------------------------------------------------- */

export type LastMethod = "password" | "google";

export function readLastMethod(): LastMethod | null {
  try {
    const v = localStorage.getItem(LAST_METHOD_KEY);
    return v === "password" || v === "google" ? v : null;
  } catch {
    return null;
  }
}

export function writeLastMethod(m: LastMethod) {
  try {
    localStorage.setItem(LAST_METHOD_KEY, m);
  } catch {
    /* storage blocked: it's only a nicety */
  }
}

/* -------------------------------------------------------------------------- */
/*  Login error classification                                                */
/* -------------------------------------------------------------------------- */

export type LoginErrorKind =
  | "credentials"
  | "unverified"
  | "locked"
  | "offline"
  | "unavailable"
  | "timeout"
  | "server";

export interface LoginError {
  kind: LoginErrorKind;
  message: string;
}

const GENERIC_CREDENTIALS = "That email and password don't match. Check them and try again.";

export function describeLoginError(err: unknown): LoginError {
  const text = err instanceof Error ? err.message : "";
  const isOffline =
    typeof navigator !== "undefined" && navigator.onLine === false;
  const isTimeout = /timed?\s*out|timeout|aborted due to timeout/i.test(text);

  if (err instanceof ApiError) {
    if (err.isNetworkError) {
      if (isOffline) {
        return {
          kind: "offline",
          message: "You’re not connected to the internet. Check your connection and try again.",
        };
      }
      if (isTimeout) {
        return {
          kind: "timeout",
          message: "Pathfinder is taking too long to respond. Please try again shortly.",
        };
      }
      return {
        kind: "unavailable",
        message: "We can’t reach the Pathfinder service right now. It may be temporarily unavailable. Please try again shortly.",
      };
    }
    if (err.status === 429) {
      return { kind: "locked", message: "Too many attempts. Please wait a few minutes before trying again." };
    }
    if (err.isForbidden && /verif/i.test(text)) {
      return { kind: "unverified", message: "Please verify your email to continue." };
    }
    if ([502, 503, 504].includes(err.status)) {
      return {
        kind: "unavailable",
        message: "The Pathfinder service is temporarily unavailable. Please try again shortly.",
      };
    }
    if (err.isServerError) {
      return { kind: "server", message: "Something went wrong on our side. Please try again in a moment." };
    }
    return { kind: "credentials", message: GENERIC_CREDENTIALS };
  }

  // Auth APIs should preserve ApiError instances; these checks are defensive
  // for errors raised by browser APIs or older call sites.
  if (/verif/i.test(text)) return { kind: "unverified", message: "Please verify your email to continue." };
  if (/too many|rate limit|try again later/i.test(text)) {
    return { kind: "locked", message: "Too many attempts. Please wait a few minutes before trying again." };
  }
  if (isTimeout) {
    return {
      kind: "timeout",
      message: "Pathfinder is taking too long to respond. Please try again shortly.",
    };
  }
  if (isOffline) {
    return {
      kind: "offline",
      message: "You’re not connected to the internet. Check your connection and try again.",
    };
  }
  if (/network|failed to fetch|fetch failed|load failed|connection refused|econnrefused|err_name_not_resolved/i.test(text)) {
    return {
      kind: "unavailable",
      message: "We can’t reach the Pathfinder service right now. It may be temporarily unavailable. Please try again shortly.",
    };
  }
  return { kind: "credentials", message: GENERIC_CREDENTIALS };
}
