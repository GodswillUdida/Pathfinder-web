import { apiClient } from "@/lib/api/client";
import type { ApiList } from "@/features/admin/ui";
import type { ProgrammeFormValues } from "@/features/admin/schemas";

export type ProgramStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface AdminProgram {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: ProgramStatus;
  image: string | null;
  createdAt: string;
}

export interface ProgramFilters {
  search: string;
  status: ProgramStatus | "";
  offset: number;
}

export const PROGRAMS_PAGE_SIZE = 50;

export const programKeys = {
  all: ["admin", "programs"] as const,
  list: (filters: ProgramFilters) => ["admin", "programs", "list", filters] as const,
};

function assertOk(response: { success: boolean; message?: string }, fallback: string): void {
  if (!response.success) throw new Error(response.message ?? fallback);
}

export async function listPrograms({ search, status, offset }: ProgramFilters) {
  const params = new URLSearchParams({
    limit: String(PROGRAMS_PAGE_SIZE),
    offset: String(offset),
  });
  if (search) params.set("q", search);
  if (status) params.set("status", status);
  const response = (await apiClient.get<AdminProgram[]>(`/programs?${params.toString()}`)) as ApiList<AdminProgram>;
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load programmes.");
  }
  return { items: response.data, meta: response.meta };
}

function toPayload(values: ProgrammeFormValues, editing: boolean) {
  const title = values.title.trim();
  const description = values.description.trim();
  const slug = (values.slug ?? "").trim();
  const image = (values.image ?? "").trim();
  return {
    title,
    description,
    ...(slug ? { slug } : {}),
    // On edit, an empty field clears the image; on create it is simply omitted.
    ...(editing ? { image: image || null } : image ? { image } : {}),
  };
}

export async function createProgram(values: ProgrammeFormValues): Promise<void> {
  const response = await apiClient.post<AdminProgram>("/programs", {
    ...toPayload(values, false),
    status: "DRAFT",
  });
  assertOk(response, "Could not create the programme.");
}

export async function updateProgram(id: string, values: ProgrammeFormValues): Promise<void> {
  const response = await apiClient.patch<AdminProgram>(
    `/programs/${encodeURIComponent(id)}`,
    toPayload(values, true),
  );
  assertOk(response, "Could not save the programme.");
}

export async function transitionProgram(id: string, action: "publish" | "archive"): Promise<void> {
  const response = await apiClient.post<AdminProgram>(`/programs/${encodeURIComponent(id)}/${action}`);
  assertOk(response, "Could not update the programme.");
}

export async function deleteProgram(id: string): Promise<void> {
  const response = await apiClient.delete<unknown>(`/programs/${encodeURIComponent(id)}`);
  assertOk(response, "Could not delete the programme.");
}

export async function restoreProgram(id: string): Promise<void> {
  const response = await apiClient.post<AdminProgram>(`/programs/${encodeURIComponent(id.trim())}/restore`);
  assertOk(response, "Could not restore the programme.");
}