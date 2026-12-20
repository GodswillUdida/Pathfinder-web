import type { Metadata } from "next";
import { InstructorProfilePage } from "@/features/instructor/InstructorProfilePage";

export const metadata: Metadata = { title: "Profile settings · Teaching" };

export default function InstructorSettingsRoute() {
  return <InstructorProfilePage />;
}
