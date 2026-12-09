import type { ProgramCatalogItem, ProgramPublicDetail } from "@/types/catalog";
import type { ProgramBySlugResponse, ProgramListResponse } from "@/types/api";
import { apiClient } from "@/lib/api/client";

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

    return apiClient.get<ProgramCatalogItem[]>(
      "/programs?" + query.toString(),
    ) as Promise<ProgramListResponse>;
  },

  getBySlug(slug: string): Promise<ProgramBySlugResponse> {
    return apiClient.get<ProgramPublicDetail>(
      "/programs/by-slug/" + encodeURIComponent(slug),
    ) as Promise<ProgramBySlugResponse>;
  },
} as const;
