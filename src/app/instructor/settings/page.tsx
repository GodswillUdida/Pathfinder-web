import type { Metadata } from "next";
import { InstructorProfilePage } from "@/features/instructor/InstructorProfilePage";

export const metadata: Metadata = { title: "Profile settings" };

export default function InstructorSettingsRoute() {
  return <InstructorProfilePage />;
}
