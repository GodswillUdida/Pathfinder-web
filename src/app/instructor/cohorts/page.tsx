import type { Metadata } from "next";
import { InstructorCohortsPage } from "@/features/instructor/InstructorCohortsPage";

export const metadata: Metadata = { title: "Cohorts · Teaching" };

export default function InstructorCohortsRoute() {
  return <InstructorCohortsPage />;
}
