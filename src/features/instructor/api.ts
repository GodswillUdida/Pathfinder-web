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


export interface InstructorCohortSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  centre: string | null;
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  completionPolicy: string;
  createdAt: string;
  updatedAt: string;
  _count: { members: number; courses: number };
  courses: Array<{ course: { id: string; title: string; code: string | null; status: string } }>;
}

export interface InstructorCohortDetail extends InstructorCohortSummary {
  instructors: Array<{ user: { id: string; name: string; profileImage: string | null } }>;
}

export interface InstructorCohortStudent {
  id: string;
  status: string;
  source: string;
  joinedAt: string;
  leftAt: string | null;
  expiresAt: string | null;
  student: {
    id: string;
    studentCode: string | null;
    status: string;
    user: { id: string; name: string; email: string; phone: string | null; profileImage: string | null };
  };
}

export interface InstructorCohortPage {
  cohorts: InstructorCohortSummary[];
  meta: InstructorPageMeta;
}

export async function getInstructorCohorts(params: {
  page: number;
  limit: number;
  search?: string;
}): Promise<InstructorCohortPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());

  const response = await apiClient.get<InstructorCohortSummary[]>(
    `/instructor/cohorts?${query.toString()}`,
  ) as InstructorListResponse<InstructorCohortSummary[]>;

  if (!response.success || !response.data || !response.meta) {
    throw new Error(response.message ?? "Could not load your assigned cohorts.");
  }

  return { cohorts: response.data, meta: response.meta };
}

export async function getInstructorCohort(cohortId: string): Promise<InstructorCohortDetail> {
  const response = await apiClient.get<InstructorCohortDetail>(
    `/instructor/cohorts/${encodeURIComponent(cohortId)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load this cohort.");
  }
  return response.data;
}

export interface InstructorCohortStudentPage {
  students: InstructorCohortStudent[];
  meta: InstructorPageMeta;
}

export async function getInstructorCohortStudents(params: {
  cohortId: string;
  page: number;
  limit: number;
  search?: string;
  status?: string;
}): Promise<InstructorCohortStudentPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status) query.set("status", params.status);

  const response = await apiClient.get<InstructorCohortStudent[]>(
    `/instructor/cohorts/${encodeURIComponent(params.cohortId)}/students?${query.toString()}`,
  ) as InstructorListResponse<InstructorCohortStudent[]>;

  if (!response.success || !response.data || !response.meta) {
    throw new Error(response.message ?? "Could not load this cohort roster.");
  }

  return { students: response.data, meta: response.meta };
}


export interface InstructorCourseLearner {
  id: string;
  status: string;
  source: string;
  startedAt: string;
  expiresAt: string | null;
  progressPercentage: number;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    profileImage: string | null;
    studentProfile: { studentCode: string | null; status: string } | null;
  };
}

export async function getInstructorCourseStudents(params: {
  courseId: string;
  page: number;
  limit: number;
  search?: string;
}): Promise<{ students: InstructorCourseLearner[]; meta: InstructorPageMeta }> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());

  const response = await apiClient.get<InstructorCourseLearner[]>(
    `/instructor/courses/${encodeURIComponent(params.courseId)}/students?${query.toString()}`,
  ) as InstructorListResponse<InstructorCourseLearner[]>;

  if (!response.success || !response.data || !response.meta) {
    throw new Error(response.message ?? "Could not load this course roster.");
  }

  return { students: response.data, meta: response.meta };
}

export interface InstructorStudentDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
  createdAt: string;
  studentProfile: {
    id: string;
    studentCode: string | null;
    status: string;
    registrationSource: string;
    registeredAt: string | null;
    cohortMemberships: Array<{
      id: string;
      status: string;
      joinedAt: string;
      expiresAt: string | null;
      cohort: { id: string; name: string; status: string };
    }>;
  } | null;
  enrollments: Array<{
    id: string;
    status: string;
    source: string;
    startedAt: string;
    expiresAt: string | null;
    progressPercentage: number;
    course: { id: string; title: string; code: string | null };
  }>;
}

export async function getInstructorStudent(studentId: string): Promise<InstructorStudentDetail> {
  const response = await apiClient.get<InstructorStudentDetail>(
    `/instructor/students/${encodeURIComponent(studentId)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load this learner.");
  }
  return response.data;
}
