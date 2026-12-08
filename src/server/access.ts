// src/server/access.ts
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "@/types";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export type SessionUser = User;

export interface Session {
  user: SessionUser;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/*  Low-level cookie-forwarding fetch                                         */
/* -------------------------------------------------------------------------- */

async function serverFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; status: number }> {
  const jar = await cookies();
  const cookieHeader = jar
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    return { ok: false, status: res.status };
  }

  const json = (await res.json()) as T;
  return { ok: true, data: json };
}

/* -------------------------------------------------------------------------- */
/*  Cached session                                                            */
/* -------------------------------------------------------------------------- */

/**
 * One request per React render tree. Layouts and pages that call
 * getSession() share the same result.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const result = await serverFetch<{ success: boolean; user: User | null }>(
    "/auth/me",
  );

  if (!result.ok || !result.data?.user) {
    return null;
  }

  return { user: result.data.user };
});

/* -------------------------------------------------------------------------- */
/*  Guards — call these from layouts / server components                      */
/* -------------------------------------------------------------------------- */

/**
 * Requires any authenticated user. Redirects to /login?next=…
 */
export async function requireAuth(nextPath?: string): Promise<Session> {
  const session = await getSession();
  if (!session) {
    const next = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${next}`);
  }
  return session;
}

/**
 * Requires an active Enrollment for the given course.
 * Call after requireAuth() or pass the already-resolved session.
 */
export async function requireEnrollment(
  courseId: string,
  session?: Session,
): Promise<Session> {
  const s = session ?? (await requireAuth());

  const result = await serverFetch<{
    success: boolean;
    data?: { hasAccess: boolean };
  }>(`/enrollments/check?courseId=${encodeURIComponent(courseId)}`);

  if (!result.ok || !result.data?.data?.hasAccess) {
    // Soft landing — send them to the public course page to buy
    redirect(`/courses/${courseId}`);
  }

  return s;
}

/**
 * Requires ACTIVE StudentProfile + ACTIVE non-expired CohortMember.
 */
export async function requireActiveCohortMember(
  cohortId: string,
  session?: Session,
): Promise<Session> {
  const s = session ?? (await requireAuth());

  const result = await serverFetch<{
    success: boolean;
    data?: { isMember: boolean };
  }>(`/cohorts/${encodeURIComponent(cohortId)}/membership`);

  if (!result.ok || !result.data?.data?.isMember) {
    redirect("/dashboard"); // or a dedicated "join cohort" page
  }

  return s;
}

/**
 * Requires one of the given roles.
 */
export async function requireRole(
  roles: Array<"admin" | "superadmin" | "instructor">,
  session?: Session,
): Promise<Session> {
  const s = session ?? (await requireAuth());

  const role = s.user.role as string;
  if (!roles.includes(role as "admin" | "superadmin" | "instructor")) {
    redirect("/dashboard");
  }

  return s;
}