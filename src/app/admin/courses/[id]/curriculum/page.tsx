import type { Metadata } from "next";
import { InstructorCourseDetailPage } from "@/features/instructor/InstructorCourseDetailPage";

export const metadata: Metadata = { title: "Course curriculum" };

export default async function AdminCourseCurriculumRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InstructorCourseDetailPage courseId={id} workspace="admin" />;
}
