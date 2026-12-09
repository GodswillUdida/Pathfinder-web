import type { ApiResponse } from "@/types";
import { apiClient } from "@/lib/api/client";

export interface ApplicantApplicationPayload {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  lectureCenter?: string;
  previousCenter?: string;
  isNewStudent: boolean;
  programId: string;
  level?: string;
  papers: string[];
  /**
   * Commercial cohort offer selection is deliberately independent of
   * the academic programme and selected courses.
   */
  cohortOfferId?: string;
}

export interface PendingApplication {
  verificationRequired: true;
  pendingId: string;
  codeExpiresAt: string;
  resendAvailableAt: string;
}

export interface SubmittedApplication {
  id: string;
  status: "PENDING" | "REVIEWED" | "APPROVED" | "REJECTED";
  fullName: string;
}

export type ApplicantRegistrationResult = PendingApplication | SubmittedApplication;

export interface PendingRegistrationVerification {
  pendingId: string;
  code: string;
  password: string;
}

export const intakeApi = {
  register(payload: ApplicantApplicationPayload): Promise<ApiResponse<ApplicantRegistrationResult>> {
    return apiClient.post<ApplicantRegistrationResult>("/intake/register", { ...payload });
  },

  verify(payload: PendingRegistrationVerification): Promise<ApiResponse<unknown>> {
    return apiClient.post<unknown>("/intake/register/verify", payload);
  },

  resend(pendingId: string): Promise<ApiResponse<{ codeExpiresAt: string; resendAvailableAt: string } | null>> {
    return apiClient.post<{ codeExpiresAt: string; resendAvailableAt: string } | null>(
      "/intake/register/resend",
      { pendingId },
    );
  },
} as const;
