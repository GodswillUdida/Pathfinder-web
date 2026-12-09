import type { Metadata } from "next";
import { StaffDashboard } from "@/features/dashboard/StaffDashboard";

export const metadata: Metadata = { title: "Admin overview" };

export default function AdminPage() {
  return <StaffDashboard scope="admin" />;
}
