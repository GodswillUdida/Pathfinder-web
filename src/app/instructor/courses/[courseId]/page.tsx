import type { Metadata } from "next";
import { InstructorCourseDetailPage } from "@/features/instructor/InstructorCourseDetailPage";

export const metadata: Metadata = { title: "Course details · Teaching" };

export default async function InstructorCourseRoute({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return <InstructorCourseDetailPage courseId={courseId} />;
}
