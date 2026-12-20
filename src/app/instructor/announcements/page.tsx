import type { Metadata } from "next";
import { InstructorAnnouncementsPage } from "@/features/instructor/InstructorAnnouncementsPage";

export const metadata: Metadata = { title: "Announcements · Teaching" };

export default function InstructorAnnouncementsRoute() {
  return <InstructorAnnouncementsPage />;
}
