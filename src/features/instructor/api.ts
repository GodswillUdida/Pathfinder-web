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

/** GET /api/v1/instructor/dashboard — scope is derived from the authenticated role. */
export async function fetchInstructorDashboard(): Promise<InstructorDashboardData> {
  const response = await apiClient.get<InstructorDashboardData>("/instructor/dashboard");

  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Teaching overview is unavailable");
  }

  return response.data;
}
