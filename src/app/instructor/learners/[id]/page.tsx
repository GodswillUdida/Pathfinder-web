import type { Metadata } from "next";
import { InstructorLearnerDetailPage } from "@/features/instructor/InstructorLearnerDetailPage";

export const metadata: Metadata = { title: "Learner profile" };

export default async function InstructorLearnerRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InstructorLearnerDetailPage studentId={id} />;
}
