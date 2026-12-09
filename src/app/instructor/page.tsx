import type { Metadata } from "next";
import { StaffDashboard } from "@/features/dashboard/StaffDashboard";

export const metadata: Metadata = { title: "Teaching overview" };

export default function InstructorPage() {
  return <StaffDashboard scope="instructor" />;
}
