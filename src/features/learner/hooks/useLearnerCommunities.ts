import { useQuery } from "@tanstack/react-query";
import { learnerApi } from "@/features/learner/api";

export const learnerQueryKeys = {
  all: ["learner"] as const,
  communities: () => [...learnerQueryKeys.all, "communities"] as const,
};

export function useLearnerCommunities() {
  return useQuery({
    queryKey: learnerQueryKeys.communities(),
    queryFn: () => learnerApi.communities(),
    staleTime: 30_000,
  });
}
