import { apiClient } from "@/lib/api/client";

export interface InstructorAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: "ALL_STUDENTS" | "TARGETED";
  status: "DRAFT" | "SCHEDULED" | "PUBLISHING" | "PUBLISHED" | "FAILED" | "CANCELLED";
  isPinned: boolean;
  scheduledFor: string | null;
  publishedAt: string | null;
  recipientCount: number | null;
  createdAt: string;
  targets: Array<{ id: string; cohortId: string | null; courseId: string | null }>;
}

interface InstructorAnnouncementResponse {
  success: boolean;
  message?: string;
  data?: InstructorAnnouncement[];
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

/**
 * The backend scopes instructor results to cohorts assigned to the signed-in
 * instructor. Do not replace this with the public announcements feed or an
 * unscoped cohort query.
 */
export async function getInstructorAnnouncements(): Promise<InstructorAnnouncement[]> {
  const response = await apiClient.get<InstructorAnnouncement[]>(
    "/admin/announcements?page=1&limit=6",
  ) as InstructorAnnouncementResponse;

  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load your announcements.");
  }

  return response.data;
}
