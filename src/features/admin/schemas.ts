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
