"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { PageHeader, Panel } from "@/features/dashboard/parts";
import {
  ErrorMessage,
  EmptyState,
  ActionButton,
} from "@/features/admin/ui";

interface AdminUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: string;
}

interface AdminUsersResponse {
  success: boolean;
  users?: AdminUser[];
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  message?: string;
}

export function AdminTeamPage() {
  const [page, setPage] = useState(1);
  const users = useQuery({
    queryKey: ["admin", "users", page],
    queryFn: async () => {
      const response = (await apiClient.get<unknown>(
        "/auth/users?page=" + page + "&pageSize=50",
      )) as AdminUsersResponse;
      if (!response.success || !response.users) {
        throw new Error(response.message ?? "Could not load user directory.");
      }
      return response;
    },
  });
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Access directory"
        title="User directory"
        description="Browse platform accounts and their current roles. Role changes are not available through the current backend API."
      />
      <Panel
        title={
          users.data
            ? `${users.data.total ?? users.data.users?.length ?? 0} accounts`
            : "Platform accounts"
        }
      >
        {users.isPending ? (
          <EmptyState>Loading accounts…</EmptyState>
        ) : users.isError ? (
          <ErrorMessage message={users.error.message} />
        ) : users.data?.users?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.data.users.map((user) => (
                  <tr key={user.id}>
                    <td className="py-3">
                      <p className="font-medium text-foreground">
                        {user.name || "Unnamed account"}
                      </p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </td>
                    <td className="py-3">
                      <span className="rounded-full border border-border px-2 py-1 text-xs capitalize text-muted-foreground">
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString("en-NG", {
                        dateStyle: "medium",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>No user accounts found.</EmptyState>
        )}
        {users.data?.totalPages && users.data.totalPages > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              Page {users.data.page ?? page} of {users.data.totalPages} ·{" "}
              {users.data.total ?? 0} accounts
            </p>
            <div className="flex gap-2">
              <ActionButton
                disabled={page <= 1 || users.isFetching}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Previous
              </ActionButton>
              <ActionButton
                disabled={page >= users.data.totalPages || users.isFetching}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </ActionButton>
            </div>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
