import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CohortChatPage } from "@/features/learner/components/CohortChatPage";

type Props = {
  params: Promise<{ cohortId: string }>;
};

async function CohortChatPageContent({ params }: Props) {
  const { cohortId } = await params;
  return <CohortChatPage cohortId={cohortId} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading variant="content" label="Loading cohort chat" />}>
      <CohortChatPageContent params={params} />
    </Suspense>
  );
}
