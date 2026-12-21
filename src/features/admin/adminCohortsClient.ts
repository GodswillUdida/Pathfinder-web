import { apiClient } from "@/lib/api/client";
import type { ApiList } from "@/features/admin/ui";

export type AdminCohortStatus = "DRAFT" | "UPCOMING" | "ACTIVE" | "COMPLETED" | "ARCHIVED" | "CANCELLED";

export interface AdminCohort {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  centre: string | null;
  status: AdminCohortStatus;
  startsAt: string | null;
  endsAt: string | null;
  capacity: number | null;
  createdAt?: string;
  _count?: { members: number; courses: number };
}

export interface CohortFilters {
  search: string;
  status: AdminCohortStatus | "";
  page: number;
}

export const COHORTS_PAGE_SIZE = 20;
export const cohortKeys = {
  all: ["admin", "cohorts"] as const,
  list: (filters: CohortFilters) => ["admin", "cohorts", "list", filters] as const,
};

function assertOk(response: { success: boolean; message?: string }, fallback: string) {
  if (!response.success) throw new Error(response.message ?? fallback);
}

export async function listCohorts(filters: CohortFilters) {
  const params = new URLSearchParams({ page: String(filters.page), limit: String(COHORTS_PAGE_SIZE) });
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  const response = await apiClient.get<AdminCohort[]>(`/admin/cohorts?${params.toString()}`) as ApiList<AdminCohort>;
  if (!response.success || !response.data) throw new Error(response.message ?? "Could not load cohorts.");
  return { items: response.data, meta: response.meta };
}

export async function saveCohort(id: string | null, payload: {
  name: string; slug?: string; description: string | null; centre: string | null;
  startsAt: string | null; endsAt: string | null; capacity: number | null;
}) {
  const response = id
    ? await apiClient.patch<AdminCohort>(`/admin/cohorts/${encodeURIComponent(id)}`, payload)
    : await apiClient.post<AdminCohort>("/admin/cohorts", payload);
  assertOk(response, "Could not save cohort.");
}

export async function transitionCohort(id: string, status: AdminCohortStatus) {
  const response = await apiClient.post<AdminCohort>(`/admin/cohorts/${encodeURIComponent(id)}/transition`, { status });
  assertOk(response, "Could not change cohort status.");
}

export async function deleteCohort(id: string) {
  const response = await apiClient.delete<{ deleted: boolean }>(`/admin/cohorts/${encodeURIComponent(id)}`);
  assertOk(response, "Could not delete cohort.");
}
