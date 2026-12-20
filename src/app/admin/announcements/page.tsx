import type { Metadata } from "next";
import { AdminAnnouncementsPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Announcements" };

export default function AdminAnnouncementsRoute() {
  return <AdminAnnouncementsPage />;
}
