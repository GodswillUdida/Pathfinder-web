import type { Metadata } from "next";
import { AdminCoursesPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Course management" };

export default function AdminCoursesRoute() {
  return <AdminCoursesPage />;
}
