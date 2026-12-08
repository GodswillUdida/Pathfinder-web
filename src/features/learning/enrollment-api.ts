import type { PaginatedResponse } from "@/types";
import { apiClient } from "@/lib/api/client";

export interface EnrollmentListItem {
  id: string;
  courseId: string;
  source: string;
  status: string;
  startedAt: string;
  expiresAt: string | null;
  completedAt: string | null;
  progressPercentage: number;
  hasAccess: boolean;
  course: {
    id: string;
    title: string;
    slug: string;
    thumbnail: string | null;
  };
  pricing: {
    id: string;
    name: string | null;
    accessDurationDays: number | null;
  } | null;
}

export interface ListMyEnrollmentsParams {
  limit?: number;
  offset?: number;
}

export const enrollmentApi = {
  listMine(params: ListMyEnrollmentsParams = {}): Promise<PaginatedResponse<EnrollmentListItem>> {
    const query = new URLSearchParams({
      limit: String(params.limit ?? 20),
      offset: String(params.offset ?? 0),
    });
    return apiClient.get<EnrollmentListItem[]>("/enrollments?" + query.toString()) as Promise<PaginatedResponse<EnrollmentListItem>>;
  },
} as const;
