import type { EnrollmentListItem, EnrollmentSource, EnrollmentStatus } from "./domain";
import type { CourseDetailResponse, CourseListItem, ProgramDetailResponse, ProgramSummary } from "./catalog";

/** Shared HTTP response envelopes. */
export interface ApiResponse<T = unknown, M = Record<string, unknown>> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: M;
  code?: string;
}

export interface ApiSuccessResponse<T, M = undefined> {
  success: true;
  data: T;
  message?: string;
  meta?: M;
}

export interface ApiFailureResponse {
  success: false;
  message: string;
  code?: string;
  details?: unknown;
}

export type ApiResult<T, M = undefined> =
  | ApiSuccessResponse<T, M>
  | ApiFailureResponse;

export interface OffsetPaginationMeta {
  total: number;
  limit: number;
  offset: number;
  pages: number;
  hasMore: boolean;
}

export interface PagePaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface OffsetPaginatedResponse<T>
  extends ApiSuccessResponse<T[], OffsetPaginationMeta> {}

export interface NestedPagePaginatedResponse<T>
  extends ApiSuccessResponse<T[], { pagination: PagePaginationMeta }> {}

export type MyEnrollmentListItem = EnrollmentListItem;
export type MyEnrollmentsResponse = OffsetPaginatedResponse<MyEnrollmentListItem>;

export interface EnrollmentCourseSummary {
  id: string;
  title: string;
  slug: string;
  thumbnail: string | null;
}

export interface EnrollmentAccessSummary {
  id: string;
  courseId: string;
  source: EnrollmentSource;
  status: EnrollmentStatus;
  startedAt: string;
  expiresAt: string | null;
  hasAccess: boolean;
}

/** POST /orders — exactly one product reference per line. */
export type CreateOrderItemRequest =
  | { pricingId: string; cohortOfferId?: never; quantity?: 1 }
  | { cohortOfferId: string; pricingId?: never; quantity?: 1 };

export interface CreateOrderRequest {
  items: CreateOrderItemRequest[];
  phone?: string;
}

export interface OrderDetailResponse {
  id: string;
  userId: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  totalAmount: string;
  isFreeOrder: boolean;
  currency: string;
  status: import("./domain").PaymentStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  items: Array<{
    id: string;
    pricingId: string | null;
    cohortOfferId: string | null;
    unitPrice: string;
    quantity: number;
    bonusDays: number;
    createdAt: string;
    includesCourseAccess: boolean | null;
    includedCourseIds: string[];
    cohortEndsAt: string | null;
    pricing: {
      id: string;
      name: string | null;
      accessDurationDays: number | null;
      course: { id: string; title: string; slug: string };
    } | null;
    cohortOffer: {
      id: string;
      name: string;
      cohort: {
        id: string;
        name: string;
        startsAt: string | null;
        endsAt: string | null;
      };
    } | null;
  }>;
  payments: Array<{
    id: string;
    reference: string;
    status: import("./domain").PaymentStatus;
    gateway: import("./domain").PaymentGateway;
    amount: string;
    createdAt: string;
  }>;
}

export type CreateOrderResponse = ApiSuccessResponse<OrderDetailResponse>;

export type ProgramListResponse = OffsetPaginatedResponse<ProgramSummary>;
export type ProgramByIdResponse = ApiSuccessResponse<ProgramDetailResponse>;
export type ProgramBySlugResponse = ApiSuccessResponse<ProgramDetailResponse>;

export type CourseListResponse = OffsetPaginatedResponse<CourseListItem>;
export type CourseDetailApiResponse = ApiSuccessResponse<CourseDetailResponse>;

export interface EnrollmentDetailResponse {
  id: string;
  courseId: string;
  pricingId: string | null;
  orderItemId: string | null;
  orderId: string | null;
  source: EnrollmentSource;
  status: EnrollmentStatus;
  startedAt: string;
  expiresAt: string | null;
  completedAt: string | null;
  progressPercentage: number;
  hasAccess: boolean;
  course: {
    id: string;
    title: string;
    slug: string;
    thumbnail: string | null;
    level: import("./domain").CourseLevel;
    issuesCertificate: boolean;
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
        videoAsset: {
          status: import("./domain").VideoStatus;
          thumbnailUrl: string | null;
          durationSeconds: number | null;
        } | null;
      }>;
    }>;
  };
  pricing: {
    id: string;
    name: string | null;
    price: string;
    currency: string;
    isFree: boolean;
    accessDurationDays: number | null;
  } | null;
  progressRecords: Array<{
    id: string;
    topicId: string;
    completed: boolean;
    watchedSeconds: number | null;
    lastWatchedAt: string | null;
  }>;
  certificate: Array<{
    id: string;
    issuedAt: string;
    url: string;
    verification: string;
  }>;
  order: { id: string; status: import("./domain").PaymentStatus; createdAt: string } | null;
  orderItem: { id: string; unitPrice: string; createdAt: string } | null;
}

export type EnrollmentDetailApiResponse = ApiSuccessResponse<EnrollmentDetailResponse>;

export interface OrderListItemResponse {
  id: string;
  totalAmount: string;
  isFreeOrder: boolean;
  currency: string;
  status: import("./domain").PaymentStatus;
  createdAt: string;
  expiresAt: string | null;
  items: Array<{
    id: string;
    unitPrice: string;
    quantity: number;
    pricing: {
      name: string | null;
      course: { id: string; title: string; slug: string };
    } | null;
    cohortOffer: {
      name: string;
      cohort: { id: string; name: string };
    } | null;
  }>;
}

export type OrderListResponse = OffsetPaginatedResponse<OrderListItemResponse>;
export type OrderDetailApiResponse = ApiSuccessResponse<OrderDetailResponse>;
