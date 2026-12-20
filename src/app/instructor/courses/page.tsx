import type { Metadata } from "next";
import { InstructorCoursesPage } from "@/features/instructor/InstructorCoursesPage";

export const metadata: Metadata = { title: "My courses · Teaching" };

export default function InstructorCoursesRoute() {
  return <InstructorCoursesPage />;
}
