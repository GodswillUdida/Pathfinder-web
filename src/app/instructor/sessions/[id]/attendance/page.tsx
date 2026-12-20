import type { Metadata } from "next";
import { InstructorAttendancePage } from "@/features/instructor/InstructorAttendancePage";

export const metadata: Metadata = { title: "Session attendance" };

export default async function InstructorAttendanceRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InstructorAttendancePage sessionId={id} />;
}
