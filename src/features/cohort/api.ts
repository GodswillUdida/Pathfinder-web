import { apiClient } from "@/lib/api/client";
import type { CohortDiscoveryResponse, CohortOfferPublicDetail } from "@/types/catalog";
import type { LearningMode } from "@/types/domain";

export interface DiscoverCohortsParams {
  learningMode?: LearningMode;
  centre?: string;
  page?: number;
  limit?: number;
}

export const cohortApi = {
  getOffer(offerId: string) {
    return apiClient.get<CohortOfferPublicDetail>("/cohorts/offers/" + encodeURIComponent(offerId));
  },

  discover(params: DiscoverCohortsParams = {}): Promise<CohortDiscoveryResponse> {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      limit: String(params.limit ?? 50),
    });
    if (params.learningMode) query.set("learningMode", params.learningMode);
    if (params.centre?.trim()) query.set("centre", params.centre.trim());
    return apiClient.get<CohortDiscoveryResponse["data"]>("/cohorts/discover?" + query.toString()) as Promise<CohortDiscoveryResponse>;
  },
} as const;