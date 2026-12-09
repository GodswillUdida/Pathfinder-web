// src/components/shell/ShellGate.tsx  (server)
// Authorises the workspace, then hands a serialisable user to the client shell.
// Rendered inside <Suspense> by each layout — required with cacheComponents,
// because reading cookies()/session is request-time work.
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/access";
import {
  WORKSPACE_COOKIE, WORKSPACE_HOME, canAccessWorkspace, defaultWorkspace,
  normalizeRole, type Workspace,
} from "@/lib/roles";
import { AppShell } from "./AppShell";

export async function ShellGate({ workspace, children }: { workspace: Workspace; children: ReactNode }) {
  const session = await requireAuth(WORKSPACE_HOME[workspace]);
  const role = normalizeRole(session.user.role);

  if (!canAccessWorkspace(role, workspace)) {
    const last = (await cookies()).get(WORKSPACE_COOKIE)?.value;
    // defaultWorkspace() only returns workspaces the role may open → no redirect loop.
    redirect(WORKSPACE_HOME[defaultWorkspace(role, last)]);
  }

  const { id, email } = session.user;
  const name = session.user.name?.trim() || email.split("@")[0] || "Student";
  const avatar = session.user.profileImage ?? undefined;

  return (
    <AppShell user={{ id, name, email, avatar, role }} workspace={workspace}>
      {children}
    </AppShell>
  );
}
