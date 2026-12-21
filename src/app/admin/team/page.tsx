import type { Metadata } from "next";
import { AdminTeamPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "User directory" };

export default function AdminTeamRoute() {
  return <AdminTeamPage />;
}
