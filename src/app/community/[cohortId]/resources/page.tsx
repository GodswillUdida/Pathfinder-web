import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CohortAnnouncementsPage } from "@/features/learner/components/CohortAnnouncementsPage";

type Props = {
  params: Promise<{ cohortId: string }>;
};

async function CohortAnnouncementsContent({ params }: Props) {
  const { cohortId } = await params;
  return <CohortAnnouncementsPage cohortId={cohortId} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading variant="content" label="Loading announcements" />}>
      <CohortAnnouncementsContent params={params} />
    </Suspense>
  );
}
