import type { Metadata } from "next";
import { AdminProgramsPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Programmes" };

export default function ProgramsRoute() {
  return <AdminProgramsPage />;
}
