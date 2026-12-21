import { z } from "zod";

/** Shared admin form schemas — validate before API submission. */

export const programmeFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title must be at most 200 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(5000, "Description must be at most 5000 characters"),
  slug: z
    .string()
    .trim()
    .max(120, "Slug is too long")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens")
    .optional()
    .or(z.literal("")),
  image: z
    .string()
    .trim()
    .url("Enter a valid image URL")
    .optional()
    .or(z.literal("")),
});

export type ProgrammeFormValues = z.infer<typeof programmeFormSchema>;

export const announcementFormSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  body: z.string().trim().min(5, "Body is required").max(10000),
  audience: z.enum(["ALL_STUDENTS", "TARGETED"]),
  cohortId: z.string().trim().optional(),
}).superRefine((val, ctx) => {
  if (val.audience === "TARGETED" && !val.cohortId?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Select a cohort for targeted announcements",
      path: ["cohortId"],
    });
  }
});

export type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;


export const cohortFormSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(200),
  slug: z.string().trim().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").optional().or(z.literal("")),
  description: z.string().trim().max(5000),
  centre: z.string().trim().max(200),
  startsAt: z.string(),
  endsAt: z.string(),
  capacity: z.string().refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1), "Capacity must be a whole number greater than zero"),
}).superRefine((value, ctx) => {
  if (value.startsAt && value.endsAt && new Date(value.endsAt) < new Date(value.startsAt)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "End date must be after the start date", path: ["endsAt"] });
  }
});
export type CohortFormValues = z.infer<typeof cohortFormSchema>;

export const courseFormSchema = z.object({
  title: z.string().trim().min(2, "Enter at least 2 characters").max(200),
  code: z.string().trim().min(2, "Course code is required").max(50),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"]),
  programId: z.string().min(1, "Select a programme"),
  pricingName: z.string().trim().min(1).max(100),
  price: z.string().refine((value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0, "Enter a valid non-negative price"),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/, "Use a 3-letter currency code"),
  isFree: z.boolean(),
  accessDays: z.string().refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 3650), "Enter 1–3650 days"),
  thumbnail: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  videoPreview: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  issuesCertificate: z.boolean(),
}).superRefine((value, ctx) => {
  if (value.isFree && Number(value.price) !== 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Free courses must have a zero price", path: ["price"] });
  }
});
export type CourseFormValues = z.infer<typeof courseFormSchema>;
