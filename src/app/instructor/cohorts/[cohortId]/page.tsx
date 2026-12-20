import type { Metadata } from "next";
import { InstructorCohortDetailPage } from "@/features/instructor/InstructorCohortDetailPage";

export const metadata: Metadata = { title: "Cohort details · Teaching" };

export default async function InstructorCohortRoute({
  params,
}: {
  params: Promise<{ cohortId: string }>;
}) {
  const { cohortId } = await params;
  return <InstructorCohortDetailPage cohortId={cohortId} />;
}
