import type { Metadata } from "next";
import { AdminCertificatesPage } from "@/features/admin/AdminOperationsPages";

export const metadata: Metadata = { title: "Certificates" };

export default function AdminCertificatesRoute() {
  return <AdminCertificatesPage />;
}
