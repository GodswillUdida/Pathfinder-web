// src/proxy.ts — Next 16 request proxy (replaces middleware.ts).
// Must live beside `app/`, NOT inside it.
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Cheap guards only:
 * - Cookie presence
 * - Optional role claim from a non-sensitive cookie / JWT payload if you expose one
 * - ?next= redirect preservation
 *
 * Real authorization lives in server/access.ts and is called from layouts.
 */

const AUTH_COOKIE_CANDIDATES = [
  "access_token",
  "refresh_token",
//   "session",
//   "pf_session",
] as const;

function hasSessionCookie(req: NextRequest): boolean {
  return AUTH_COOKIE_CANDIDATES.some((name) => Boolean(req.cookies.get(name)?.value));
}

// function hasSessionCookie(req: NextRequest): boolean {
//   // Presence of either token is enough for the cheap gate.
//   // Missing access_token but present refresh_token still counts as
//   // "probably has a session" — the real /auth/me call will decide.
//   return Boolean(
//     req.cookies.get("access_token")?.value ||
//       req.cookies.get("refresh_token")?.value,
//   );
// }

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/checkout",
  "/orders",
  "/certificates",
  "/notifications",
  "/settings",
  "/learn",
  "/community",
  "/admin",
  "/instructor",
  "/support"
] as const;

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
] as const;

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  const isAuthRoute = AUTH_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  const loggedIn = hasSessionCookie(req);

  // Already signed in → keep them out of auth screens
  if (loggedIn && isAuthRoute) {
    const next = req.nextUrl.searchParams.get("next");
    const dest = next && next.startsWith("/") ? next : "/dashboard";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // Protected area, no cookie → login with return path
  if (!loggedIn && isProtected) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except static assets and Next internals.
     * Adjust if you later add more public API routes that must stay open.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};