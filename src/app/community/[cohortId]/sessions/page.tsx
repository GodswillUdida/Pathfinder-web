import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CohortSessionsPage } from "@/features/learner/components/CohortSessionsPage";

type Props = {
  params: Promise<{ cohortId: string }>;
};

async function SessionsPageContent({ params }: Props) {
  const { cohortId } = await params;
  return <CohortSessionsPage cohortId={cohortId} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading variant="content" label="Loading live sessions" />}>
      <SessionsPageContent params={params} />
    </Suspense>
  );
}
