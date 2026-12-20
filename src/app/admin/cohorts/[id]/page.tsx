import type { Metadata } from "next";
import { AdminCohortDetailPage } from "@/features/admin/AdminCohortDetailPage";

export const metadata: Metadata = { title: "Cohort administration" };

export default async function AdminCohortRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminCohortDetailPage cohortId={id} />;
}
