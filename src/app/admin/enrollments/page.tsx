import type { Metadata } from "next";
import { AdminEnrollmentsPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Enrollment operations" };

export default function AdminEnrollmentsRoute() {
  return <AdminEnrollmentsPage />;
}
