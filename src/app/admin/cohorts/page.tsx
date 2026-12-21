import type { Metadata } from "next";
import { AdminCohortsPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Cohorts" };

export default function AdminCohortsRoute() {
  return <AdminCohortsPage />;
}
