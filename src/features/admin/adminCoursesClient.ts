import { apiClient } from "@/lib/api/client";
import type { ApiList } from "@/features/admin/ui";
import type { CourseFormValues } from "@/features/admin/schemas";

export type AdminCourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AdminCourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";

export interface AdminCourse {
  id: string;
  title: string;
  code: string;
  slug: string;
  description: string;
  status: AdminCourseStatus;
  level: AdminCourseLevel;
  issuesCertificate: boolean;
  thumbnail?: string | null;
  videoPreview?: string | null;
  pricings?: Array<{ id: string; name: string | null; price: string | number; currency: string; isFree: boolean; accessDurationDays: number | null }>;
}

export interface AdminProgramOption {
  id: string;
  title: string;
  slug: string;
  status: string;
}

export interface CourseFilters {
  search: string;
  status: AdminCourseStatus | "";
  offset: number;
}

export const COURSES_PAGE_SIZE = 50;
export const courseKeys = {
  all: ["admin", "courses"] as const,
  list: (filters: CourseFilters) => ["admin", "courses", "list", filters] as const,
  programs: (search: string) => ["admin", "course-program-options", search] as const,
};

function assertOk(response: { success: boolean; message?: string }, fallback: string) {
  if (!response.success) throw new Error(response.message ?? fallback);
}

export async function listCourses(filters: CourseFilters) {
  const params = new URLSearchParams({ limit: String(COURSES_PAGE_SIZE), offset: String(filters.offset) });
  if (filters.search) params.set("q", filters.search);
  if (filters.status) params.set("status", filters.status);
  const response = await apiClient.get<AdminCourse[]>(`/courses?${params.toString()}`) as ApiList<AdminCourse>;
  if (!response.success || !response.data) throw new Error(response.message ?? "Could not load courses.");
  return { items: response.data, meta: response.meta };
}

export async function listProgramOptions(search: string) {
  const params = new URLSearchParams({ limit: "50", offset: "0" });
  if (search) params.set("q", search);
  const response = await apiClient.get<AdminProgramOption[]>(`/programs?${params.toString()}`) as ApiList<AdminProgramOption>;
  if (!response.success || !response.data) throw new Error(response.message ?? "Could not load programmes.");
  return response.data;
}

export async function saveCourse(id: string | null, values: CourseFormValues) {
  const metadata = {
    title: values.title.trim(),
    code: values.code.trim(),
    description: values.description.trim(),
    level: values.level,
    issuesCertificate: values.issuesCertificate,
    thumbnail: values.thumbnail?.trim() || undefined,
    videoPreview: values.videoPreview?.trim() || undefined,
  };
  const response = id
    ? await apiClient.patch<AdminCourse>(`/courses/${encodeURIComponent(id)}`, metadata)
    : await apiClient.post<AdminCourse>(`/programs/${encodeURIComponent(values.programId)}/courses`, {
        ...metadata,
        status: "DRAFT",
        tags: [],
        pricings: [{
          name: values.pricingName.trim() || "Standard",
          price: values.isFree ? 0 : Number(values.price),
          isFree: values.isFree,
          currency: values.currency.trim().toUpperCase(),
          accessDurationDays: values.accessDays ? Number(values.accessDays) : null,
          sortOrder: 0,
          isActive: true,
        }],
      });
  assertOk(response, "Could not save course.");
}

export async function transitionCourse(id: string, operation: "publish" | "unpublish" | "archive" | "delete") {
  const response = operation === "delete"
    ? await apiClient.delete<unknown>(`/courses/${encodeURIComponent(id)}`)
    : await apiClient.post<AdminCourse>(`/courses/${encodeURIComponent(id)}/${operation}`);
  assertOk(response, "Course operation failed.");
}
