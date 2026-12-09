// src/features/dashboard/api.ts
// Staff summaries. ENDPOINT PATHS ARE PROVISIONAL — confirm against Path_BE_REAL.
// Dashboards degrade to a "metrics not connected" state on any failure, so a
// missing endpoint never breaks the page or shows invented numbers.
import { apiClient } from "@/lib/api/client";

export type StaffScope = "admin" | "instructor";

export interface SummaryMetric {
  key: string;
  label: string;
  value: number;
  format?: "number" | "currency" | "percent";
  /** % change vs previous period, if the API provides it. */
  delta?: number;
}
export interface AttentionItem {
  id: string;
  title: string;
  detail?: string;
  href?: string;
  tone?: "warning" | "info" | "danger";
}
export interface ActivityItem {
  id: string;
  text: string;
  at: string;
  href?: string;
}
export interface StaffSummary {
  metrics: SummaryMetric[];
  attention: AttentionItem[];
  activity: ActivityItem[];
}

const PATH: Record<StaffScope, string> = {
  admin: "/admin/dashboard/summary",
  instructor: "/instructor/dashboard/summary",
};

export async function fetchStaffSummary(scope: StaffScope): Promise<StaffSummary> {
  const res = await apiClient.get<StaffSummary>(PATH[scope]);
  if (!res.success || !res.data) throw new Error(res.message ?? "Summary unavailable");
  return res.data;
}
