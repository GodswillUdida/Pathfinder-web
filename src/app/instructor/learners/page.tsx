import type { Metadata } from "next";
import { InstructorLearnersPage } from "@/features/instructor/InstructorLearnersPage";

export const metadata: Metadata = { title: "Learners · Teaching" };

export default function InstructorLearnersRoute() {
  return <InstructorLearnersPage />;
}
