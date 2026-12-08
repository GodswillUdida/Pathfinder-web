import type { ApiResponse } from "@/types";
import type { ProgramWithCount } from "@/types/domain";
import { apiClient } from "@/lib/api/client";

export interface ProgramListMeta {
  total: number;
  limit: number;
  offset: number;
  pages: number;
}

export type ProgramListResponse = ApiResponse<ProgramWithCount[]> & {
  meta: ProgramListMeta;
};

export interface ListProgramsParams {
  page?: number;
  perPage?: number;
  search?: string;
}

export const programApi = {
  list(params: ListProgramsParams = {}): Promise<ProgramListResponse> {
    const limit = params.perPage ?? 12;
    const offset = params.page ? (params.page - 1) * limit : 0;
    const query = new URLSearchParams({
      status: "PUBLISHED",
      limit: String(limit),
      offset: String(offset),
    });

    if (params.search?.trim()) query.set("q", params.search.trim());

    return apiClient.get<ProgramWithCount[]>(
      `/programs?${query.toString()}`,
    ) as Promise<ProgramListResponse>;
  },

  getBySlug(slug: string): Promise<ApiResponse<ProgramWithCount>> {
    return apiClient.get<ProgramWithCount>(
      `/programs/by-slug/${encodeURIComponent(slug)}`,
    );
  },
} as const;
