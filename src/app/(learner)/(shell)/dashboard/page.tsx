import type { Metadata } from "next";
import { StudentDashboard } from "@/features/dashboard/StudentDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <StudentDashboard />;
}
