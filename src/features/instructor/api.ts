import { apiClient } from "@/lib/api/client";

export interface InstructorDashboardStatistics {
  assignedCourses: number;
  assignedCohorts: number;
  activeStudents: number;
  upcomingSessions: number;
  completedSessions: number;
  pendingSessions: number;
}

export interface InstructorDashboardSession {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
  deliveryMode: "ONLINE" | "PHYSICAL" | "HYBRID";
  cohorts: Array<{
    cohort: {
      id: string;
      name: string;
    };
  }>;
}

export interface InstructorDashboardData {
  statistics: InstructorDashboardStatistics;
  upcomingSessions: InstructorDashboardSession[];
}

export interface InstructorCohort {
  id: string;
  name: string;
  slug: string;
  centre: string | null;
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  _count: {
    members: number;
    courses: number;
  };
}

export interface InstructorSession {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  provider: "ZOOM" | "GOOGLE_MEET" | "MICROSOFT_TEAMS" | "JITSI" | "LIVEKIT" | "OTHER";
  status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
  deliveryMode: "ONLINE" | "PHYSICAL" | "HYBRID";
  attendanceEnabled: boolean;
  joinUrl: string | null;
  fallbackJoinUrl: string | null;
  course: { id: string; title: string; code: string | null } | null;
  cohorts: Array<{ cohort: { id: string; name: string } }>;
}

export interface InstructorPageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CreateInstructorSessionInput {
  title: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  provider: InstructorSession["provider"];
  joinUrl: string;
  cohortIds: string[];
  listedPublicly: boolean;
}

async function requireData<T>(response: {
  success: boolean;
  data?: T;
  message?: string;
}): Promise<T> {
  if (!response.success || response.data == null) {
    throw new Error(response.message ?? "The request could not be completed");
  }
  return response.data;
}

/** GET /api/v1/instructor/dashboard — scope is derived from the authenticated role. */
export async function fetchInstructorDashboard(): Promise<InstructorDashboardData> {
  const response = await apiClient.get<InstructorDashboardData>("/instructor/dashboard");
  return requireData(response);
}

export async function fetchInstructorCohorts(): Promise<InstructorCohort[]> {
  const response = await apiClient.get<InstructorCohort[]>("/instructor/cohorts?page=1&limit=100");
  return requireData(response);
}

export async function fetchInstructorSessions(
  query: { page?: number; limit?: number; status?: InstructorSession["status"] } = {},
): Promise<{ data: InstructorSession[]; meta?: InstructorPageMeta }> {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 50),
  });
  if (query.status) params.set("status", query.status);

  const response = await apiClient.get<InstructorSession[]>(
    `/instructor/sessions?${params.toString()}`,
  );
  return {
    data: await requireData(response),
    meta: response.meta as InstructorPageMeta | undefined,
  };
}

export async function createInstructorSession(
  input: CreateInstructorSessionInput,
): Promise<InstructorSession> {
  const response = await apiClient.post<InstructorSession>("/instructor/sessions", { ...input });
  return requireData(response);
}

export async function transitionInstructorSession(
  sessionId: string,
  status: "LIVE" | "ENDED" | "CANCELLED",
  reason?: string,
): Promise<InstructorSession> {
  const response = await apiClient.post<InstructorSession>(
    `/instructor/sessions/${sessionId}/transition`,
    { status, ...(reason ? { reason } : {}) },
  );
  return requireData(response);
}


export interface InstructorAttendanceRow {
  id: string;
  sessionId: string;
  userId: string;
  outcome: "PRESENT" | "LATE" | "LEFT_EARLY" | "ABSENT" | "EXCUSED" | "UNVERIFIED";
  state: "PROVISIONAL" | "FINALIZED" | "REOPENED";
  attendedSeconds: number;
  requiredSeconds: number;
  user: {
    id: string;
    name: string | null;
    email: string;
    profileImage: string | null;
  };
}

export interface InstructorSessionDetail extends InstructorSession {
  qrAttendanceEnabled: boolean;
  passcode?: string | null;
  recordingUrl?: string | null;
  _count?: { attendances: number };
}

export async function fetchInstructorSession(sessionId: string): Promise<InstructorSessionDetail> {
  const response = await apiClient.get<InstructorSessionDetail>(`/instructor/sessions/${sessionId}`);
  return requireData(response);
}

export async function fetchInstructorSessionAttendance(
  sessionId: string,
): Promise<InstructorAttendanceRow[]> {
  const response = await apiClient.get<InstructorAttendanceRow[]>(
    `/instructor/sessions/${sessionId}/attendance`,
  );
  return requireData(response);
}

export async function initializeInstructorAttendanceRoster(
  sessionId: string,
): Promise<{ rosterSize: number; created: number }> {
  const response = await apiClient.post<{ rosterSize: number; created: number }>(
    `/instructor/sessions/${sessionId}/attendance/roster`,
  );
  return requireData(response);
}

export async function submitInstructorAttendanceSheet(
  sessionId: string,
  entries: Array<{ userId: string; present: boolean }>,
): Promise<unknown> {
  const response = await apiClient.post<unknown>(
    `/instructor/sessions/${sessionId}/attendance/sheet`,
    { entries },
  );
  return requireData(response);
}

export async function finalizeInstructorSessionAttendance(
  sessionId: string,
): Promise<{ finalized: number; skippedUnverified: number }> {
  const response = await apiClient.post<{ finalized: number; skippedUnverified: number }>(
    `/instructor/sessions/${sessionId}/attendance/finalize`,
  );
  return requireData(response);
}


export interface InstructorAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: "ALL_STUDENTS" | "TARGETED";
  status: "DRAFT" | "SCHEDULED" | "PUBLISHING" | "PUBLISHED" | "FAILED" | "CANCELLED";
  sendEmail: boolean;
  isPinned: boolean;
  scheduledFor: string | null;
  publishedAt: string | null;
  recipientCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  targets: Array<{ id: string; cohortId: string | null; courseId: string | null }>;
}

export interface CreateInstructorAnnouncementInput {
  title: string;
  body: string;
  audience: "ALL_STUDENTS" | "TARGETED";
  cohortIds?: string[];
  sendEmail: false;
  isPinned: boolean;
  publish: boolean;
}

export async function fetchInstructorAnnouncements(
  query: { page?: number; limit?: number; status?: InstructorAnnouncement["status"] } = {},
): Promise<InstructorAnnouncement[]> {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 50),
  });
  if (query.status) params.set("status", query.status);
  const response = await apiClient.get<InstructorAnnouncement[]>(
    `/instructor/announcements?${params.toString()}`,
  );
  return requireData(response);
}

export async function createInstructorAnnouncement(
  input: CreateInstructorAnnouncementInput,
): Promise<InstructorAnnouncement> {
  const response = await apiClient.post<InstructorAnnouncement>(
    "/instructor/announcements",
    { ...input },
  );
  return requireData(response);
}

export async function transitionInstructorAnnouncement(
  id: string,
  action: "publish" | "unpublish" | "archive",
): Promise<InstructorAnnouncement> {
  const response = await apiClient.post<InstructorAnnouncement>(
    `/instructor/announcements/${id}/${action}`,
  );
  return requireData(response);
}
