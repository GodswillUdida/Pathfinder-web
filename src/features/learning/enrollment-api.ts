import type {
  MyEnrollmentListItem,
  MyEnrollmentsResponse,
  EnrollmentDetailApiResponse,
  EnrollmentDetailResponse,
} from "@/types/api";
import { apiClient } from "@/lib/api/client";

export interface ListMyEnrollmentsParams {
  limit?: number;
  offset?: number;
}

export const enrollmentApi = {
  listMine(params: ListMyEnrollmentsParams = {}): Promise<MyEnrollmentsResponse> {
    const query = new URLSearchParams({
      limit: String(params.limit ?? 20),
      offset: String(params.offset ?? 0),
    });

    return apiClient.get<MyEnrollmentListItem[]>(
      "/enrollments?" + query.toString(),
    ) as Promise<MyEnrollmentsResponse>;
  },

  getOne(id: string): Promise<EnrollmentDetailApiResponse> {
    return apiClient.get<EnrollmentDetailResponse>(
      "/enrollments/" + encodeURIComponent(id),
    ) as Promise<EnrollmentDetailApiResponse>;
  },
} as const;
