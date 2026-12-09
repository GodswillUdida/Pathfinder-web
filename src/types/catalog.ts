// Public catalogue payloads mirror backend select shapes; keep these narrower than admin models.
import type { Course, CoursePricing, InstructorSummary } from "./domain";

export interface CourseCatalogProgramRef {
  position: number;
  program: { id: string; title: string; slug: string };
}

export interface CourseCatalogPricing {
  id: string;
  name: string | null;
  price: string;
  currency: string;
  isFree: boolean;
  accessDurationDays: number | null;
}

export interface CourseCatalogItem extends Pick<Course,
  "id" | "title" | "slug" | "code" | "description" | "thumbnail" | "level" |
  "tags" | "status" | "issuesCertificate" | "totalDurationSeconds" | "createdAt" | "instructorId"
> {
  pricings: CourseCatalogPricing[];
  programs: CourseCatalogProgramRef[];
}

export interface ProgramCatalogItem {
  id: string;
  title: string;
  description: string;
  slug: string;
  image: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  _count: { courses: number };
}

export interface ProgramPublicDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  image: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
  courses: Array<{
    position: number;
    course: {
      id: string;
      title: string;
      slug: string;
      thumbnail: string | null;
      level: Course["level"];
      status: Course["status"];
      totalDurationSeconds: number;
      pricings: CourseCatalogPricing[];
    };
  }>;
}

export interface CoursePublicDetail extends Pick<Course,
  "id" | "title" | "slug" | "code" | "description" | "thumbnail" | "videoPreview" |
  "level" | "tags" | "status" | "issuesCertificate" | "totalDurationSeconds" |
  "createdAt" | "updatedAt" | "instructorId"
> {
  pricings: Array<Pick<CoursePricing,
    "id" | "name" | "price" | "currency" | "isFree" | "accessDurationDays" | "sortOrder" | "isActive"
  >>;
  programs: CourseCatalogProgramRef[];
  modules: Array<{
    id: string;
    title: string;
    position: number;
    totalDurationSeconds: number;
    topics: Array<{ id: string; title: string; position: number; durationSeconds: number }>;
  }>;
}

export interface CourseAdminDetail extends Course {
  instructor: InstructorSummary | null;
  pricings: CoursePricing[];
  programs: CourseCatalogProgramRef[];
}

export interface CohortOfferCatalogItem {
  id: string;
  name: string;
  price: string;
  currency: string;
  includesCourseAccess: boolean;
  bonusDays: number;
  opensAt: string | null;
  closesAt: string | null;
  isActive: boolean;
  cohort: { id: string; name: string; slug: string };
}


/** Public GET /programs list projection (PROGRAM_SUMMARY_SELECT). */
export type ProgramSummary = ProgramCatalogItem;

/** Public GET /programs/:id and /programs/by-slug/:slug projection. */
export type ProgramDetailResponse = ProgramPublicDetail;

/** Course GET list projection from COURSE_LIST_SELECT. */
export type CourseListItem = CourseCatalogItem;

/** Course GET detail projection from COURSE_DETAIL_SELECT. */
export type CourseDetailResponse = CoursePublicDetail;
