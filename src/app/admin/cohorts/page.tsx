import type { Metadata } from "next";
import { InstructorCohortsPage } from "@/features/instructor/InstructorCohortsPage";

export const metadata: Metadata = { title: "Cohorts" };

export default function AdminCohortsRoute() {
  return <InstructorCohortsPage />;
}
