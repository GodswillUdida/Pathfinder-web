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

export interface InstructorDashboard {
  statistics: {
    assignedCourses: number;
    assignedCohorts: number;
    activeStudents: number;
    upcomingSessions: number;
    completedSessions: number;
    pendingSessions: number;
  };
  upcomingSessions: Array<{
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
    deliveryMode: string;
    cohorts: Array<{ cohort: { id: string; name: string } }>;
  }>;
}

interface InstructorListResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: { page: number; limit: number; total: number; pages: number; hasMore: boolean };
}

/** Dashboard data is computed by the instructor-scoped backend endpoint. */
export async function getInstructorDashboard(): Promise<InstructorDashboard> {
  const response = await apiClient.get<InstructorDashboard>("/instructor/dashboard");
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load your teaching overview.");
  }
  return response.data;
}

/**
 * The instructor route applies assignment-scoped filtering. Do not substitute
 * the admin route or a public announcements endpoint here.
 */
export async function getInstructorAnnouncements(): Promise<InstructorAnnouncement[]> {
  const response = await apiClient.get<InstructorAnnouncement[]>(
    "/instructor/announcements?page=1&limit=6",
  ) as InstructorListResponse<InstructorAnnouncement[]>;

  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load your announcements.");
  }

  return response.data;
}
