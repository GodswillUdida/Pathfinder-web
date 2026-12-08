// types/admin.ts
// Admin form/mutation inputs. Narrow domain.ts — never redeclare models.

import { z } from "zod";
import type {
  CourseLevel,
  CourseStatus,
  ProgramStatus,
  ResourceType,
  StudentStatus,
} from "./domain";

export const DND_TYPE = {
  MODULE: "module",
  TOPIC: "topic",
} as const;

export const MODULE_GROUP = "modules";

// ────────────────────────────────────────────────
// Pricing form
// ────────────────────────────────────────────────

export const pricingFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Plan name is required").max(60),
  price: z.coerce.number().min(0, "Price must be ≥ 0"),
  currency: z
    .string()
    .length(3, "Currency must be a 3-letter code")
    .toUpperCase()
    .default("NGN"),
  /** null = lifetime. */
  accessDurationDays: z.coerce.number().int().min(1).nullable(),
  /** Free extra days on top of accessDurationDays (ignored when lifetime). */
  bonusDays: z.coerce.number().int().min(0).default(0),
  isFree: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type PricingFormValues = z.infer<typeof pricingFormSchema>;

// ────────────────────────────────────────────────
// Topic resources
// ────────────────────────────────────────────────

export const topicResourceInputSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["PDF", "EXCEL", "WORD", "TEMPLATE", "LINK"] satisfies readonly ResourceType[]),
  title: z.string().min(1, "Resource title is required"),
  url: z.string().url("Must be a valid URL"),
  position: z.number().int().min(0).default(0),
});

export type TopicResourceInput = z.infer<typeof topicResourceInputSchema>;

// ────────────────────────────────────────────────
// Module / Topic
// ────────────────────────────────────────────────

export interface CreateModuleInput {
  title: string;
  description?: string;
  position?: number;
}

export type UpdateModuleInput = Partial<CreateModuleInput>;

export interface CreateTopicInput {
  title: string;
  resources?: TopicResourceInput[];
}

export type UpdateTopicInput = Partial<CreateTopicInput>;

// ────────────────────────────────────────────────
// Course / Program
// ────────────────────────────────────────────────

export interface CourseFormInput {
  title: string;
  description: string;
  slug?: string | null;
  code: string;
  thumbnail?: File | string | null;
  videoPreview?: File | string | null;
  level: CourseLevel;
  status: CourseStatus;
  issuesCertificate: boolean;
  tags: string[];
  pricings: PricingFormValues[];
  instructorId?: string | null;
}

export interface ProgramFormInput {
  title: string;
  description: string;
  image?: File | string | null;
  status: ProgramStatus;
}

// ────────────────────────────────────────────────
// Cohort / seat admin
// ────────────────────────────────────────────────

export interface CohortFormInput {
  name: string;
  slug?: string;
  description?: string | null;
  centre?: string | null;
  status?: "UPCOMING" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
  startsAt?: string | null;
  endsAt?: string | null;
  capacity?: number | null;
  courseIds?: string[];
  instructorIds?: string[];
}

export interface CohortOfferFormInput {
  name: string;
  price: number;
  currency?: string;
  includesCourseAccess: boolean;
  bonusDays?: number;
  opensAt?: string | null;
  closesAt?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export interface GrantEnrollmentInput {
  userId: string;
  courseId: string;
  reason: string;
  access:
    | { mode: "lifetime" }
    | { mode: "days"; days: number }
    | { mode: "until"; expiresAt: string };
}

export interface StudentStatusUpdateInput {
  status: StudentStatus;
  statusReason?: string | null;
}

// ────────────────────────────────────────────────
// List filters
// ────────────────────────────────────────────────

export interface ListCoursesParams {
  page?: number;
  perPage?: number;
  search?: string;
  programId?: string;
  status?: CourseStatus;
  level?: CourseLevel;
}

export interface ListCohortsParams {
  page?: number;
  perPage?: number;
  search?: string;
  status?: "UPCOMING" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
  centre?: string;
}

export interface CourseAnalytics {
  courseId: string;
  totalEnrollments: number;
  completionRate: number;
  averageProgress: number;
  revenue: number;
}