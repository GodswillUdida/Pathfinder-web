import type {
  LearningMode,
  ApplicantStatus,
  StudentRegistrationSource,
  StudentStatus,
  SessionUser,
} from "./domain";
import type { ApiSuccessResponse, NestedPagePaginatedResponse } from "./api";

/** POST /intake/register. papers contains published course IDs belonging to programId. */
export interface CreateApplicantRequest {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  lectureCenter?: string;
  previousCenter?: string;
  isNewStudent: boolean;
  programId: string;
  learningMode: LearningMode;
  password?: string;
  level?: string;
  careerChallenges?: string;
  referredBy?: string;
  documents?: string[];
  papers: string[];
  employment?: { placeOfWork?: string; position?: string };
  sponsor?: {
    name?: string;
    phone?: string;
    email?: string;
    location?: string;
    workplace?: string;
  };
  cohortOfferId?: string;
}

export type UpdateApplicantRequest = Partial<
  Omit<CreateApplicantRequest, "password">
>;

export interface VerifyApplicantRegistrationRequest {
  pendingId: string;
  code: string;
}

export interface ResendApplicantRegistrationRequest {
  pendingId: string;
}

export interface ApplicantPaperResponse {
  id: string;
  paperName: string;
  courseId: string | null;
  course: { id: string; title: string; code: string } | null;
}

export interface ApplicantResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  lectureCenter: string | null;
  previousCenter: string | null;
  isNewStudent: boolean;
  level: string | null;
  programId: string | null;
  learningMode: LearningMode;
  program: { id: string; title: string; slug: string } | null;
  program: { id: string; title: string; slug: string } | null;
  papers: ApplicantPaperResponse[];
  careerChallenges: string | null;
  referredBy: string | null;
  documents: string[];
  status: ApplicantStatus;
  userId: string | null;
  cohortOfferId: string | null;
  approvedAt: string | null;
  autoApproved: boolean;
  createdAt: string;
  updatedAt: string;
  employment: {
    id: string;
    placeOfWork: string | null;
    position: string | null;
  } | null;
  sponsor: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    location: string | null;
    workplace: string | null;
  } | null;
  studentProfile: {
    id: string;
    status: StudentStatus;
    registrationSource: StudentRegistrationSource;
    userId: string;
  } | null;
  emailVerificationRequired?: boolean;
}

export interface PendingApplicantVerification {
  verificationRequired: true;
  pendingId: string;
  codeExpiresAt: string;
  resendAvailableAt: string;
}

export type RegisterApplicantResponse =
  | ApiSuccessResponse<ApplicantResponse>
  | ApiSuccessResponse<PendingApplicantVerification>;

export type VerifyApplicantRegistrationResponse = ApiSuccessResponse<{
  user: SessionUser;
}>;

export type ApplicantListResponse =
  NestedPagePaginatedResponse<ApplicantResponse>;

export type ResendApplicantRegistrationResponse = ApiSuccessResponse<{
  resendAvailableAt: string;
  codeExpiresAt: string;
} | null>;

export interface ListApplicantsParams {
  page?: number;
  limit?: number;
  status?: ApplicantStatus;
  search?: string;
  sortBy?: "createdAt" | "fullName";
  sortOrder?: "asc" | "desc";
}

export interface UpdateApplicantStatusRequest {
  status: Exclude<ApplicantStatus, "PENDING">;
}

export interface ApplicantStatusUpdateResponse {
  id: string;
  email: string;
  status: Exclude<ApplicantStatus, "PENDING">;
  updatedAt: string;
}
