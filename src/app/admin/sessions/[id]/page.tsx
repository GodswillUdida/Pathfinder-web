import type { Metadata } from "next";
import { InstructorSessionDetailPage } from "@/features/instructor/InstructorSessionDetailPage";

export const metadata: Metadata = { title: "Session and attendance" };

export default async function AdminSessionRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InstructorSessionDetailPage sessionId={id} />;
}
