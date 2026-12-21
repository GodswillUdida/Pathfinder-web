import type { Metadata } from "next";
import { AdminApplicationsPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Applications" };

export default function AdminApplicationsRoute() {
  return <AdminApplicationsPage />;
}
