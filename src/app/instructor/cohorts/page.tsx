import type { Metadata } from "next";
import { InstructorCohortsPage } from "@/features/instructor/InstructorCohortsPage";

export const metadata: Metadata = { title: "My cohorts" };

export default function InstructorCohortsRoute() {
  return <InstructorCohortsPage />;
}
