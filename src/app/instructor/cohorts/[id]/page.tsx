import type { Metadata } from "next";
import { InstructorCohortDetailPage } from "@/features/instructor/InstructorCohortDetailPage";

export const metadata: Metadata = { title: "Cohort overview" };

export default async function InstructorCohortRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InstructorCohortDetailPage cohortId={id} />;
}
