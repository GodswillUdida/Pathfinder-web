import type { Metadata } from "next";
import { InstructorCoursesPage } from "@/features/instructor/InstructorCoursesPage";

export const metadata: Metadata = { title: "Courses" };

export default function AdminCoursesRoute() {
  return <InstructorCoursesPage />;
}
