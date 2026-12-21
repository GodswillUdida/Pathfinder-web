import { apiClient } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api";

export interface LearnerCertificate {
  id: string;
  enrollmentId: string;
  issuedAt: string;
  url: string;
  verification: string;
  courseTitleAtIssuance: string;
  revokedAt: string | null;
  revocationReason: string | null;
  enrollment: { course: { id: string; title: string; slug: string } };
}

export interface LearnerNotification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  refType: string | null;
  refId: string | null;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  success: boolean;
  data?: LearnerNotification[];
  meta?: { page: number; limit: number; total: number; totalPages: number; unreadCount: number };
}

export interface LearnerCommunity {
  cohortId: string;
  membershipStatus: string;
  expiresAt: string | null;
  joinedAt: string;
  cohort: {
    id: string;
    name: string;
    slug: string;
    status: string;
    startsAt: string | null;
    endsAt: string | null;
    completionPolicy: string;
    centre: string | null;
  };
}

export interface LearnerChatRoom {
  id: string;
  cohortId: string | null;
  name: string;
  isReadOnly: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LearnerChatMessage {
  id: string;
  roomId: string;
  senderId: string | null;
  type: string;
  body: string | null;
  attachments: unknown[];
  replyToId: string | null;
  clientMessageId: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  sender?: { id: string; name: string; profileImage?: string | null } | null;
}

export interface LearnerTopicResource {
  id: string;
  type: string;
  title: string;
  url: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  status: string;
  position: number;
}

export interface LearnerModuleTopic {
  id: string;
  contentType: "VIDEO" | "ARTICLE" | "FILE" | "URL" | "PDF";
  contentBody: string | null;
  contentUrl: string | null;
  videoAsset: { status: string; provider: string; thumbnailUrl: string | null; durationSeconds: number | null; readyAt: string | null } | null;
  resources: LearnerTopicResource[];
}

export interface LearnerLiveSession {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  provider: string;
  status: string;
  cohorts?: Array<{ cohortId: string }>;
}

export interface LearnerAnnouncement {
  id: string;
  title: string;
  body: string;
  publishedAt: string | null;
  isPinned: boolean;
  createdAt: string;
  author?: { name: string } | null;
}

export const learnerApi = {
  certificates(): Promise<ApiResponse<LearnerCertificate[]>> {
    return apiClient.get<LearnerCertificate[]>("/certificate");
  },

  notifications(params: { page?: number; limit?: number; unreadOnly?: boolean } = {}): Promise<NotificationListResponse> {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      limit: String(params.limit ?? 20),
    });
    if (params.unreadOnly !== undefined) query.set("unreadOnly", String(params.unreadOnly));
    return apiClient.get<LearnerNotification[]>("/notifications?" + query.toString()) as Promise<NotificationListResponse>;
  },

  unreadCount(): Promise<ApiResponse<{ unreadCount: number }>> {
    return apiClient.get<{ unreadCount: number }>("/notifications/unread-count");
  },

  markNotificationRead(id: string): Promise<ApiResponse<LearnerNotification>> {
    return apiClient.post<LearnerNotification>("/notifications/" + encodeURIComponent(id) + "/read");
  },

  markAllNotificationsRead(): Promise<ApiResponse<{ marked: number }>> {
    return apiClient.post<{ marked: number }>("/notifications/read-all");
  },

  communities(): Promise<ApiResponse<LearnerCommunity[]>> {
    return apiClient.get<LearnerCommunity[]>("/community/me");
  },

  announcements(): Promise<ApiResponse<LearnerAnnouncement[]>> {
    return apiClient.get<LearnerAnnouncement[]>("/announcements");
  },

  cohortAnnouncements(cohortId: string): Promise<ApiResponse<LearnerAnnouncement[]>> {
    return apiClient.get<LearnerAnnouncement[]>("/cohorts/" + encodeURIComponent(cohortId) + "/announcements");
  },

  chatRooms(cohortId: string): Promise<ApiResponse<LearnerChatRoom[]>> {
    return apiClient.get<LearnerChatRoom[]>("/cohorts/" + encodeURIComponent(cohortId) + "/chat/rooms");
  },

  chatMessages(roomId: string, limit = 50): Promise<ApiResponse<LearnerChatMessage[]>> {
    return apiClient.get<LearnerChatMessage[]>("/chat/rooms/" + encodeURIComponent(roomId) + "/messages?limit=" + limit);
  },

  sendChatMessage(roomId: string, body: string, clientMessageId: string): Promise<ApiResponse<LearnerChatMessage>> {
    return apiClient.post<LearnerChatMessage>("/chat/rooms/" + encodeURIComponent(roomId) + "/messages", {
      body,
      type: "TEXT",
      clientMessageId,
      attachments: [],
    });
  },

  markChatRead(roomId: string): Promise<ApiResponse<{ roomId: string; userId: string; lastReadAt: string }>> {
    return apiClient.post<{ roomId: string; userId: string; lastReadAt: string }>("/chat/rooms/" + encodeURIComponent(roomId) + "/read", {});
  },

  liveSessions(cohortId: string): Promise<ApiResponse<LearnerLiveSession[]>> {
    return apiClient.get<LearnerLiveSession[]>("/live-sessions?cohortId=" + encodeURIComponent(cohortId) + "&upcomingOnly=true");
  },

  joinLiveSession(id: string): Promise<ApiResponse<{ joinUrl: string | null; passcode: string | null; fallbackJoinUrl: string | null; roomName: string | null; status: string }>> {
    return apiClient.get<{ joinUrl: string | null; passcode: string | null; fallbackJoinUrl: string | null; roomName: string | null; status: string }>("/live-sessions/" + encodeURIComponent(id) + "/join");
  },

  moduleTopics(moduleId: string): Promise<ApiResponse<LearnerModuleTopic[]>> {
    return apiClient.get<LearnerModuleTopic[]>("/topics/module/" + encodeURIComponent(moduleId));
  },

  topicPlayback(topicId: string): Promise<ApiResponse<{ playbackUrl: string }>> {
    return apiClient.get<{ playbackUrl: string }>("/topics/" + encodeURIComponent(topicId) + "/playback");
  },

  updateProgress(input: { enrollmentId: string; topicId: string; watchedSeconds?: number; completed?: boolean; attemptId?: string }): Promise<ApiResponse<unknown>> {
    return apiClient.post<unknown>("/progress", input);
  },

  markTopicComplete(enrollmentId: string, topicId: string, completed: boolean, attemptId?: string): Promise<ApiResponse<unknown>> {
    return apiClient.patch<unknown>("/progress/" + encodeURIComponent(enrollmentId) + "/topics/" + encodeURIComponent(topicId) + "/complete", { completed, attemptId });
  },
} as const;
