// src/lib/roles.ts
// Single source of truth for roles → workspaces.
//
// A *role* is what the account IS (stored on the user, never changes by
// clicking a switcher). A *workspace* is which shell the person is looking at.
// Permissions always derive from the role, so a superadmin viewing the
// instructor workspace keeps every admin privilege.
import type { Role } from "@/types/domain";

export type Workspace = "student" | "instructor" | "admin" | "support";

export const WORKSPACE_COOKIE = "pf_workspace";

const ROLES: readonly Role[] = ["student", "instructor", "admin", "superadmin", "support"];

/** Unknown / missing roles collapse to the least-privileged one. */
export function normalizeRole(raw: string | null | undefined): Role {
  return ROLES.includes(raw as Role) ? (raw as Role) : "student";
}

const WORKSPACES_BY_ROLE: Record<Role, readonly Workspace[]> = {
  student: ["student"],
  instructor: ["instructor"],
  admin: ["admin", "instructor"],
  superadmin: ["admin", "instructor", "support"],
  support: ["support"],
};

export function workspacesFor(role: Role): readonly Workspace[] {
  return WORKSPACES_BY_ROLE[role];
}

export function canAccessWorkspace(role: Role, ws: Workspace): boolean {
  return WORKSPACES_BY_ROLE[role].includes(ws);
}

/** admin + superadmin keep admin privileges in *every* workspace. */
export function hasAdminPrivileges(role: Role): boolean {
  return role === "admin" || role === "superadmin";
}

export const WORKSPACE_HOME: Record<Workspace, string> = {
  student: "/dashboard",
  instructor: "/instructor",
  admin: "/admin",
  support: "/support",
};

export function isWorkspace(v: string | null | undefined): v is Workspace {
  return v === "student" || v === "instructor" || v === "admin" || v === "support";
}

/** Last-used workspace if still allowed, otherwise the role's first one. */
export function defaultWorkspace(role: Role, last?: string | null): Workspace {
  if (isWorkspace(last) && canAccessWorkspace(role, last)) return last;
  return WORKSPACES_BY_ROLE[role][0];
}

export function workspaceFromPath(pathname: string): Workspace {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === "/instructor" || pathname.startsWith("/instructor/")) return "instructor";
  if (pathname === "/support" || pathname.startsWith("/support/")) return "support";
  return "student";
}

export const ROLE_LABEL: Record<Role, string> = {
  student: "Student",
  instructor: "Instructor",
  admin: "Admin",
  superadmin: "Super admin",
  support: "Support",
};

export const WORKSPACE_META: Record<Workspace, { label: string; blurb: string }> = {
  student: { label: "Learning", blurb: "Courses, progress, community" },
  instructor: { label: "Teaching", blurb: "Your courses and learners" },
  admin: { label: "Administration", blurb: "Catalog, people, operations" },
  support: { label: "Support", blurb: "Assistance and troubleshooting" },
};

/** Client-only: remember the last workspace so the next sign-in lands there. */
export function rememberWorkspace(ws: Workspace): void {
  if (typeof document === "undefined") return;
  document.cookie = `${WORKSPACE_COOKIE}=${ws}; path=/; max-age=31536000; samesite=lax`;
}
