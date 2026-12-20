import type { Metadata } from "next";
import { InstructorLearnerDetailPage } from "@/features/instructor/InstructorLearnerDetailPage";

export const metadata: Metadata = { title: "Learner profile · Teaching" };

export default async function InstructorLearnerRoute({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  return <InstructorLearnerDetailPage studentId={studentId} />;
}
