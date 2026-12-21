import type { Metadata } from "next";
import { AdminStudentsPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Student management" };

export default function AdminStudentsRoute() {
  return <AdminStudentsPage />;
}
