import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CohortCommunityPage } from "@/features/learner/components/CohortCommunityPage";

type Props = {
  params: Promise<{ cohortId: string }>;
};

async function CommunityPageContent({ params }: Props) {
  const { cohortId } = await params;
  return <CohortCommunityPage cohortId={cohortId} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading variant="community" label="Loading community" />}>
      <CommunityPageContent params={params} />
    </Suspense>
  );
}
