// types/catalog.ts
// Endpoint payload shapes for the public catalog. Trimmed vs full domain models.
// Confirm against live responses before trusting optional joins.

import type {
  CohortOffer,
  Course,
  CoursePricing,
  InstructorSummary,
  ModuleWithTopics,
} from "./domain";

export interface CourseCatalogProgramRef {
  position: number;
  program: {
    id: string;
    title: string;
    slug: string;
  };
}

export interface CourseCatalogPricing {
  id: string;
  name: string | null;
  price: string;
  currency: string;
  isFree: boolean;
  accessDurationDays: number | null;
  /** Present on schema v3 list payloads; default 0 if API omits. */
  bonusDays?: number;
}

export interface CourseCatalogItem
  extends Pick<
    Course,
    | "id"
    | "title"
    | "slug"
    | "code"
    | "description"
    | "thumbnail"
    | "level"
    | "tags"
    | "status"
    | "issuesCertificate"
    | "totalDurationSeconds"
    | "createdAt"
    | "updatedAt"
    | "instructorId"
  > {
  pricings: CourseCatalogPricing[];
  programs: CourseCatalogProgramRef[];
}

/** Provisional until GET /courses/slug/:courseSlug is confirmed. */
export type CourseDetailItem = CourseCatalogItem;

export interface CoursePublicDetail
  extends Pick<
    Course,
    | "id"
    | "title"
    | "slug"
    | "description"
    | "thumbnail"
    | "videoPreview"
    | "level"
    | "tags"
    | "totalDurationSeconds"
    | "createdAt"
    | "instructorId"
  > {
  modules: ModuleWithTopics[];
  pricings: CoursePricing[];
  programs: CourseCatalogProgramRef[];
  instructor: InstructorSummary | null;
}

export interface CatalogProgramGroup {
  program: CourseCatalogProgramRef["program"] | null;
  courses: CourseCatalogItem[];
}

export interface CourseAdminDetail extends Course {
  instructor: InstructorSummary | null;
  pricings: CoursePricing[];
  programs: CourseCatalogProgramRef[];
}

/**
 * Active cohort seats for the public/offer catalog.
 * Confirm shape against GET /cohort-offers (or equivalent) when wired.
 */
export interface CohortOfferCatalogItem
  extends Pick<
    CohortOffer,
    | "id"
    | "name"
    | "price"
    | "currency"
    | "includesCourseAccess"
    | "bonusDays"
    | "opensAt"
    | "closesAt"
    | "isActive"
  > {
  cohort: NonNullable<CohortOffer["cohort"]>;
}