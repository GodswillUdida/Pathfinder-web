import { apiClient } from "@/lib/api/client";
import type {
  ResourceStatus,
  ResourceType,
  TopicContentType,
  VideoProvider,
  VideoStatus,
} from "@/types/domain";
import { uploadBunnyTus, type BunnyTusCredentials } from "./bunnyTusUpload";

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

export async function fetchInstructorAnnouncementsPage(
  query: { page?: number; limit?: number; status?: InstructorAnnouncement["status"] } = {},
): Promise<{ data: InstructorAnnouncement[]; meta?: InstructorPageMeta }> {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 20),
  });
  if (query.status) params.set("status", query.status);
  const response = await apiClient.get<InstructorAnnouncement[]>(
    `/instructor/announcements?${params.toString()}`,
  );
  return {
    data: await requireData(response),
    meta: response.meta as InstructorPageMeta | undefined,
  };
}

export async function fetchInstructorAnnouncements(
  query: { page?: number; limit?: number; status?: InstructorAnnouncement["status"] } = {},
): Promise<InstructorAnnouncement[]> {
  return (await fetchInstructorAnnouncementsPage(query)).data;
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


// Read-only course and cohort management contracts exposed by the Instructor API.
export interface InstructorCourseSummary {
  id: string;
  instructorId: string | null;
  title: string;
  slug: string;
  code: string | null;
  description: string | null;
  thumbnail: string | null;
  level: string | null;
  status: string;
  totalDurationSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface InstructorCourse extends InstructorCourseSummary {
  modules: Array<{
    id: string;
    title: string;
    description: string | null;
    position: number;
    totalDurationSeconds: number;
    topics: Array<{
      id: string;
      title: string;
      position: number;
      durationSeconds: number;
    }>;
  }>;
  _count: { enrollments: number; cohortCourses: number };
}

export interface InstructorCohortDetail extends InstructorCohort {
  description: string | null;
  completionPolicy: string;
  courses: Array<{
    course: { id: string; title: string; code: string | null; status: string };
  }>;
  instructors?: Array<{
    user: { id: string; name: string | null; profileImage: string | null };
  }>;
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
    user: {
      id: string;
      name: string | null;
      email: string;
      phone: string | null;
      profileImage: string | null;
    };
  };
}

export interface InstructorCourseStudent {
  id: string;
  status: string;
  source: string;
  startedAt: string;
  expiresAt: string | null;
  progressPercentage: number;
  user: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    profileImage: string | null;
    studentProfile: { studentCode: string | null; status: string } | null;
  };
}

export interface InstructorStudent {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  profileImage: string | null;
  createdAt: string;
  studentProfile: {
    id: string;
    studentCode: string | null;
    status: string;
    registrationSource: string;
    registeredAt: string;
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

export interface InstructorProfile {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  profileImage: string | null;
  role: string;
  createdAt?: string;
  updatedAt?: string;
}

async function fetchPaged<T>(path: string): Promise<{ data: T[]; meta?: InstructorPageMeta }> {
  const response = await apiClient.get<T[]>(path);
  return { data: await requireData(response), meta: response.meta as InstructorPageMeta | undefined };
}

export async function fetchInstructorCourses(query: { page?: number; limit?: number; search?: string } = {}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 20),
  });
  if (query.search?.trim()) params.set("search", query.search.trim());
  return fetchPaged<InstructorCourseSummary>(`/instructor/courses?${params.toString()}`);
}

export async function fetchInstructorCourse(courseId: string): Promise<InstructorCourse> {
  const response = await apiClient.get<InstructorCourse>(`/instructor/courses/${courseId}`);
  return requireData(response);
}

export async function fetchInstructorCourseStudents(courseId: string, query: { page?: number; limit?: number; search?: string } = {}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 50),
  });
  if (query.search?.trim()) params.set("search", query.search.trim());
  return fetchPaged<InstructorCourseStudent>(`/instructor/courses/${courseId}/students?${params.toString()}`);
}

export async function fetchInstructorCohortList(query: { page?: number; limit?: number; search?: string } = {}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 50),
  });
  if (query.search?.trim()) params.set("search", query.search.trim());
  return fetchPaged<InstructorCohort>(`/instructor/cohorts?${params.toString()}`);
}

export async function fetchInstructorCohort(cohortId: string): Promise<InstructorCohortDetail> {
  const response = await apiClient.get<InstructorCohortDetail>(`/instructor/cohorts/${cohortId}`);
  return requireData(response);
}

export async function fetchInstructorCohortStudents(cohortId: string, query: { page?: number; limit?: number; search?: string; status?: string } = {}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 50),
  });
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.status) params.set("status", query.status);
  return fetchPaged<InstructorCohortStudent>(`/instructor/cohorts/${cohortId}/students?${params.toString()}`);
}

export async function fetchInstructorStudent(studentId: string): Promise<InstructorStudent> {
  const response = await apiClient.get<InstructorStudent>(`/instructor/students/${studentId}`);
  return requireData(response);
}

export async function fetchInstructorProfile(): Promise<InstructorProfile> {
  const response = await apiClient.get<InstructorProfile>("/instructor/profile");
  return requireData(response);
}

export async function updateInstructorProfile(input: {
  name?: string | null;
  phone?: string | null;
  profileImage?: string | null;
}): Promise<InstructorProfile> {
  const response = await apiClient.patch<InstructorProfile>("/instructor/profile", input);
  return requireData(response);
}


export interface InstructorChatRoom {
  id: string;
  cohortId: string | null;
  courseId: string | null;
  name: string;
  isReadOnly: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InstructorChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  type: string;
  body: string | null;
  attachments: unknown[];
  replyToId: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  sender: { id: string; name: string | null; role: string };
}

export async function fetchInstructorChatRooms(cohortId: string): Promise<InstructorChatRoom[]> {
  const response = await apiClient.get<InstructorChatRoom[]>(`/cohorts/${cohortId}/chat/rooms`);
  return requireData(response);
}

export async function fetchInstructorChatMessages(roomId: string): Promise<InstructorChatMessage[]> {
  const response = await apiClient.get<InstructorChatMessage[]>(`/chat/rooms/${roomId}/messages?limit=100`);
  return requireData(response);
}

export async function sendInstructorChatMessage(roomId: string, body: string): Promise<InstructorChatMessage> {
  const response = await apiClient.post<InstructorChatMessage>(`/chat/rooms/${roomId}/messages`, {
    body,
    type: "TEXT",
    attachments: [],
  });
  return requireData(response);
}

export async function markInstructorChatRead(roomId: string): Promise<void> {
  const response = await apiClient.post<{ roomId: string; userId: string; lastReadAt: string }>(
    `/chat/rooms/${roomId}/read`,
    {},
  );
  await requireData(response);
}


export interface InstructorModule {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  courseId: string;
  position: number;
  totalDurationSeconds: number;
  topics: Array<{
    id: string;
    title: string;
    slug: string;
    position: number;
    durationSeconds: number;
  }>;
}

export interface InstructorTopic {
  id: string;
  title: string;
  contentType: TopicContentType;
  contentBody: string | null;
  contentUrl: string | null;
  slug: string;
  moduleId: string;
  position: number;
  durationSeconds: number;
  createdAt: string;
  updatedAt: string;
  videoAsset: {
    status: VideoStatus;
    provider: VideoProvider;
    thumbnailUrl: string | null;
    durationSeconds: number | null;
    readyAt: string | null;
  } | null;
  resources: InstructorTopicResource[];
}

export interface InstructorTopicResource {
  id: string;
  type: ResourceType;
  title: string;
  url: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  status: ResourceStatus;
  position: number;
}

export type InstructorTopicResourceUpdate =
  | { action: "UPDATE"; id: string; title?: string }
  | { action: "ADD"; type: "LINK"; title: string; url: string }
  | { action: "ADD"; type: Exclude<ResourceType, "LINK">; title: string };

export async function createInstructorModule(
  courseId: string,
  input: { title: string; description?: string },
): Promise<InstructorModule> {
  const response = await apiClient.post<InstructorModule>(`/modules/${courseId}`, input);
  return requireData(response);
}

export async function updateInstructorModule(
  moduleId: string,
  input: { title?: string; description?: string; position?: number },
): Promise<InstructorModule> {
  const response = await apiClient.patch<InstructorModule>(`/modules/${moduleId}`, input);
  return requireData(response);
}

export async function deleteInstructorModule(moduleId: string): Promise<void> {
  const response = await apiClient.delete<unknown>(`/modules/${moduleId}`);
  if (!response.success) throw new Error(response.message ?? "Could not delete module");
}

export async function fetchInstructorModuleTopics(moduleId: string): Promise<InstructorTopic[]> {
  const response = await apiClient.get<InstructorTopic[]>(`/topics/module/${moduleId}`);
  return requireData(response);
}

export class InstructorTopicUploadError extends Error {
  constructor(message: string, public readonly topicId: string) {
    super(message);
    this.name = "InstructorTopicUploadError";
  }
}

export async function resumeInstructorTopicVideo(
  moduleId: string,
  topicId: string,
  file: File,
  onProgress: (percentage: number) => void,
): Promise<void> {
  const identityKey = `pathfinder:pending-topic-file:${topicId}`;
  const savedIdentity = localStorage.getItem(identityKey);
  const currentIdentity = JSON.stringify({
    name: file.name, size: file.size, lastModified: file.lastModified, type: file.type,
  });
  if (!savedIdentity || savedIdentity !== currentIdentity) {
    throw new Error("Choose the exact original file to resume this upload.");
  }
  const credentialsResponse = await apiClient.post<BunnyTusCredentials>(
    `/topics/${topicId}/video-upload`,
    { fileName: file.name, mimeType: file.type, sizeBytes: file.size },
  );
  const credentials = await requireData(credentialsResponse);
  await uploadBunnyTus(file, credentials, topicId, onProgress);
  localStorage.removeItem(`pathfinder:pending-topic-upload:${moduleId}`);
  localStorage.removeItem(identityKey);
  sessionStorage.removeItem(`pathfinder:topic-create-key:${moduleId}`);
  sessionStorage.removeItem(`pathfinder:topic-create-draft:${moduleId}`);
}

export async function createInstructorTopic(
  moduleId: string,
  input: {
    title: string;
    contentType: InstructorTopic["contentType"];
    contentBody?: string;
    contentUrl?: string;
    file?: File;
    onProgress?: (percentage: number) => void;
    signal?: AbortSignal;
  },
  idempotencyKey: string,
): Promise<InstructorTopic> {
  if (!idempotencyKey.trim() || idempotencyKey.length > 255) {
    throw new Error("A valid topic creation key is required.");
  }
  const { file, onProgress, signal, ...content } = input;
  let topic: InstructorTopic;
  if (file && content.contentType !== "VIDEO") {
    const form = new FormData();
    form.append("title", content.title);
    form.append("contentType", content.contentType);
    form.append("resources", JSON.stringify([{
      type: content.contentType === "PDF" ? "PDF" : "FILE",
      title: file.name,
    }]));
    form.append("resourceFiles", file);
    topic = await requireData(await apiClient.post<InstructorTopic>(
      `/topics/module/${moduleId}`,
      form,
      { headers: { "Idempotency-Key": idempotencyKey }, signal },
    ));
  } else {
    topic = await requireData(await apiClient.post<InstructorTopic>(
      `/topics/module/${moduleId}`,
      content,
      { headers: { "Idempotency-Key": idempotencyKey }, signal },
    ));
  }
  // Keep the original key and draft until the complete operation succeeds.
  // A video topic is not complete until its TUS upload has finished.

  if (content.contentType === "VIDEO") {
    if (!file) throw new Error("Select a video file to upload.");
    localStorage.setItem(`pathfinder:pending-topic-upload:${moduleId}`, topic.id);
    localStorage.setItem(`pathfinder:pending-topic-file:${topic.id}`, JSON.stringify({ name: file.name, size: file.size, lastModified: file.lastModified, type: file.type }));
    try {
      const credentialsResponse = await apiClient.post<BunnyTusCredentials>(
        `/topics/${topic.id}/video-upload`,
        { fileName: file.name, mimeType: file.type, sizeBytes: file.size },
      );
      const credentials = await requireData(credentialsResponse);
      await uploadBunnyTus(file, credentials, topic.id, onProgress ?? (() => undefined), signal);
      localStorage.removeItem(`pathfinder:pending-topic-upload:${moduleId}`);
      localStorage.removeItem(`pathfinder:pending-topic-file:${topic.id}`);
    } catch (error) {
      throw new InstructorTopicUploadError(
        error instanceof Error ? error.message : "Video upload was interrupted.",
        topic.id,
      );
    }
  }

  // For VIDEO, this point is reached only after the TUS upload succeeds.
  // For non-video topics, the topic create request is the complete operation.
  sessionStorage.removeItem(`pathfinder:topic-create-key:${moduleId}`);
  sessionStorage.removeItem(`pathfinder:topic-create-draft:${moduleId}`);
  return topic;
}

export async function updateInstructorTopicResources(
  topicId: string,
  resources: InstructorTopicResourceUpdate[],
  files: File[] = [],
): Promise<void> {
  const form = new FormData();
  form.append("resources", JSON.stringify(resources));
  for (const file of files) form.append("resourceFiles", file);

  const response = await apiClient.patch<unknown>(`/topics/${topicId}`, form);
  if (!response.success) {
    throw new Error(response.message ?? "Could not update topic resources");
  }
}

export async function updateInstructorTopic(
  topicId: string,
  input: { title: string },
): Promise<void> {
  const response = await apiClient.patch<unknown>(`/topics/${topicId}`, input);
  if (!response.success) throw new Error(response.message ?? "Could not update topic");
}

export async function deleteInstructorTopic(topicId: string): Promise<void> {
  const response = await apiClient.delete<unknown>(`/topics/${topicId}`);
  if (!response.success) throw new Error(response.message ?? "Could not delete topic");
}


export async function updateInstructorSession(
  sessionId: string,
  input: {
    title: string;
    description?: string | null;
    startsAt: string;
    endsAt: string;
    joinUrl?: string | null;
  },
): Promise<InstructorSession> {
  const response = await apiClient.patch<InstructorSession>(
    `/instructor/sessions/${sessionId}`,
    input,
  );
  return requireData(response);
}

export interface InstructorQrAttendanceToken {
  token: string;
  expiresAt: string;
  sessionId: string;
  purpose: "CHECK_IN";
}

export async function openInstructorQrAttendance(sessionId: string): Promise<InstructorQrAttendanceToken> {
  const response = await apiClient.post<InstructorQrAttendanceToken>(
    `/instructor/sessions/${sessionId}/attendance/qr`,
  );
  return requireData(response);
}

export async function reconcileInstructorAttendance(sessionId: string): Promise<{ reconciled: number }> {
  const response = await apiClient.post<{ reconciled: number }>(
    `/instructor/sessions/${sessionId}/attendance/reconcile`,
  );
  return requireData(response);
}
