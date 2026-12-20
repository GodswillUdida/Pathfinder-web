import type { Metadata } from "next";
import { InstructorSessionsPage } from "@/features/instructor/InstructorSessionsPage";

export const metadata: Metadata = { title: "Live sessions · Teaching" };

export default function InstructorSessionsRoute() {
  return <InstructorSessionsPage />;
}
