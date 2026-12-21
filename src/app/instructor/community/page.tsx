import type { Metadata } from "next";
import { InstructorCommunityPage } from "@/features/instructor/InstructorCommunityPage";

export const metadata: Metadata = { title: "Cohort chat" };

export default function InstructorCommunityRoute() {
  return <InstructorCommunityPage />;
}
