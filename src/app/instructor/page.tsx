import type { Metadata } from "next";
import { InstructorOverview } from "@/features/instructor/InstructorOverview";

export const metadata: Metadata = { title: "Teaching overview" };

export default function InstructorPage() {
  return <InstructorOverview />;
}
