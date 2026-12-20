import type { Metadata } from "next";
import { AdminProgramDetailPage } from "@/features/admin/AdminProgramDetailPage";

export const metadata: Metadata = { title: "Programme management" };

export default async function AdminProgramRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminProgramDetailPage programId={id} />;
}
