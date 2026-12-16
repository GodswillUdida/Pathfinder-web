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

export interface InstructorCourseSummary {
  id: string;
  title: string;
  slug: string;
  code: string | null;
  description: string | null;
  thumbnail: string | null;
  level: string;
  status: string;
  totalDurationSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface InstructorCourseDetail extends InstructorCourseSummary {
  modules: Array<{
    id: string;
    title: string;
    position: number;
    totalDurationSeconds: number;
    topics: Array<{
      id: string;
      title: string;
      position: number;
      durationSeconds: number;
    }>;
  }>;
  _count: {
    enrollments: number;
    cohortCourses: number;
  };
}

export interface InstructorPageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasMore: boolean;
}

interface InstructorListResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: InstructorPageMeta;
}

export interface InstructorCoursePage {
  courses: InstructorCourseSummary[];
  meta: InstructorPageMeta;
}

export async function getInstructorCourses(params: {
  page: number;
  limit: number;
  search?: string;
}): Promise<InstructorCoursePage> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());

  const response = await apiClient.get<InstructorCourseSummary[]>(
    `/instructor/courses?${query.toString()}`,
  ) as InstructorListResponse<InstructorCourseSummary[]>;

  if (!response.success || !response.data || !response.meta) {
    throw new Error(response.message ?? "Could not load your assigned courses.");
  }

  return { courses: response.data, meta: response.meta };
}

export async function getInstructorCourse(courseId: string): Promise<InstructorCourseDetail> {
  const response = await apiClient.get<InstructorCourseDetail>(
    `/instructor/courses/${encodeURIComponent(courseId)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load this course.");
  }
  return response.data;
}
