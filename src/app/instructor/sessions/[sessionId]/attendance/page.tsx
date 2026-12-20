import type { Metadata } from "next";
import { InstructorAttendancePage } from "@/features/instructor/InstructorAttendancePage";

export const metadata: Metadata = { title: "Session attendance · Teaching" };

export default async function InstructorSessionAttendanceRoute({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return <InstructorAttendancePage sessionId={sessionId} />;
}
