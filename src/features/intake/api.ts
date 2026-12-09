import type { ApiResponse } from "@/types/api";
import { apiClient } from "@/lib/api/client";
import type {
  ApplicantListResponse,
  ApplicantResponse,
  ApplicantStatusUpdateResponse,
  CreateApplicantRequest,
  ListApplicantsParams,
  PendingApplicantVerification,
  RegisterApplicantResponse,
  ResendApplicantRegistrationRequest,
  ResendApplicantRegistrationResponse,
  UpdateApplicantRequest,
  UpdateApplicantStatusRequest,
  VerifyApplicantRegistrationRequest,
  VerifyApplicantRegistrationResponse,
} from "@/types/intake";

function buildApplicantQuery(params: ListApplicantsParams = {}): string {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);
  const value = query.toString();
  return value ? `?${value}` : "";
}

export const intakeApi = {
  /** Public route; supports an authenticated applicant or anonymous registration. */
  register(data: CreateApplicantRequest): Promise<RegisterApplicantResponse> {
    return apiClient.post<
      ApplicantResponse | PendingApplicantVerification
    >("/intake/register", { ...data }) as Promise<RegisterApplicantResponse>;
  },

  /** Creates the account and applicant only after the email code is verified. */
  verifyRegistration(
    data: VerifyApplicantRegistrationRequest,
  ): Promise<VerifyApplicantRegistrationResponse> {
    return apiClient.post<{ user: import("@/types/domain").SessionUser }>(
      "/intake/register/verify",
      { ...data },
    ) as Promise<VerifyApplicantRegistrationResponse>;
  },

  resendRegistration(
    data: ResendApplicantRegistrationRequest,
  ): Promise<ResendApplicantRegistrationResponse> {
    return apiClient.post<
      { resendAvailableAt: string; codeExpiresAt: string } | null
    >("/intake/register/resend", { ...data }) as Promise<ResendApplicantRegistrationResponse>;
  },

  listApplicants(
    params: ListApplicantsParams = {},
  ): Promise<ApplicantListResponse> {
    return apiClient.get<ApplicantResponse[]>(
      "/intake" + buildApplicantQuery(params),
    ) as Promise<ApplicantListResponse>;
  },

  getApplicant(id: string): Promise<ApiResponse<ApplicantResponse>> {
    return apiClient.get<ApplicantResponse>(
      `/intake/${encodeURIComponent(id)}`,
    );
  },

  updateApplicant(
    id: string,
    data: UpdateApplicantRequest,
  ): Promise<ApiResponse<ApplicantResponse>> {
    return apiClient.put<ApplicantResponse>(
      `/intake/${encodeURIComponent(id)}`,
      { ...data },
    );
  },

  updateApplicantStatus(
    id: string,
    data: UpdateApplicantStatusRequest,
  ): Promise<ApiResponse<ApplicantStatusUpdateResponse>> {
    return apiClient.patch<ApplicantStatusUpdateResponse>(
      `/intake/${encodeURIComponent(id)}/status`,
      { ...data },
    );
  },

  deleteApplicant(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<void>(
      `/intake/${encodeURIComponent(id)}`,
    );
  },
} as const;
