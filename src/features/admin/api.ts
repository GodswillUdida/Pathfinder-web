import { apiClient } from "@/lib/api/client";
import { getInstructorDashboard, type InstructorDashboard } from "@/features/instructor/api";

interface ListEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: {
    total?: number;
    pagination?: { total?: number };
  };
}

export interface ApplicantStats {
  total: number;
  pending: number;
  reviewed: number;
  approved: number;
  rejected: number;
}

export interface AdminDashboardData {
  teaching: InstructorDashboard | null;
  applicants: ApplicantStats | null;
  programmes: number | null;
  announcements: number | null;
  users: number | null;
  sourceErrors: string[];
}

async function getListTotal(path: string): Promise<number> {
  const response = await apiClient.get<unknown>(path) as ListEnvelope<unknown>;
  if (!response.success) {
    throw new Error(response.message ?? "Could not load administrative records.");
  }

  const total = response.meta?.total ?? response.meta?.pagination?.total;
  if (typeof total === "number" && Number.isFinite(total)) return total;

  // A one-record page without pagination metadata is not a trustworthy total.
  throw new Error("The API did not return a total count for this resource.");
}

async function getApplicantStats(): Promise<ApplicantStats> {
  const response = await apiClient.get<ApplicantStats>("/intake/stats");
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load applicant statistics.");
  }
  return response.data;
}

async function getUsersTotal(): Promise<number> {
  const response = await apiClient.get<unknown>(
    "/auth/users?page=1&pageSize=1",
  ) as ListEnvelope<unknown>;
  if (!response.success) {
    throw new Error(response.message ?? "Could not load user accounts.");
  }
  const total = response.meta?.total ?? response.meta?.pagination?.total;
  if (typeof total !== "number" || !Number.isFinite(total)) {
    throw new Error("The users endpoint did not return a total count.");
  }
  return total;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const [teachingResult, applicantResult, programmeResult, announcementResult, usersResult] =
    await Promise.allSettled([
      getInstructorDashboard(),
      getApplicantStats(),
      getListTotal("/programs?limit=1&offset=0"),
      getListTotal("/admin/announcements?page=1&limit=1"),
      getUsersTotal(),
    ]);

  const sourceErrors: string[] = [];
  const valueOrNull = <T,>(result: PromiseSettledResult<T>, label: string): T | null => {
    if (result.status === "fulfilled") return result.value;
    sourceErrors.push(label);
    return null;
  };

  return {
    teaching: valueOrNull(teachingResult, "Teaching operations"),
    applicants: valueOrNull(applicantResult, "Admissions"),
    programmes: valueOrNull(programmeResult, "Programmes"),
    announcements: valueOrNull(announcementResult, "Announcements"),
    users: valueOrNull(usersResult, "User accounts"),
    sourceErrors,
  };
}
