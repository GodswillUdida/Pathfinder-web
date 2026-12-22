"use client";

import Link from "next/link";
import { ArrowUpRight, Award, Clock3 } from "lucide-react";
import { ActionButton, StatusBadge } from "@/features/admin/ui";
import type { AdminCourse } from "./adminCoursesClient";

const dateFormat = new Intl.NumberFormat("en-NG");
const statusTone = { DRAFT: "warning", PUBLISHED: "success", ARCHIVED: "neutral" } as const;

interface CourseRowProps {
  course: AdminCourse;
  busy: boolean;
  onEdit: () => void;
  onAction: (operation: "publish" | "unpublish" | "archive" | "delete") => void;
}

export function CourseRow({ course, busy, onEdit, onAction }: CourseRowProps) {
  const pricing = course.pricings?.[0];
  const priceLabel = pricing
    ? pricing.isFree
      ? "Free"
      : `${pricing.currency} ${dateFormat.format(Number(pricing.price))}`
    : "Pricing not returned";
  return (
    <li className="grid gap-3 px-4 py-4 transition-colors hover:bg-muted/25 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center" aria-busy={busy || undefined}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            <Link href={`/admin/courses/${course.id}`} className="rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{course.title}</Link>
          </h3>
          <StatusBadge tone={statusTone[course.status]}>{course.status.toLowerCase()}</StatusBadge>
          {course.issuesCertificate ? <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground"><Award className="size-3.5" aria-hidden/> Certificate</span> : null}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{course.code} <span aria-hidden>·</span> {course.level.toLowerCase()} <span aria-hidden>·</span> {priceLabel}</p>
        <p className="mt-1 line-clamp-2 max-w-3xl text-sm leading-5 text-muted-foreground">{course.description}</p>
        {pricing?.accessDurationDays ? <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="size-3" aria-hidden/>{pricing.accessDurationDays} days access</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        <Link href={`/admin/courses/${course.id}/curriculum`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
          Curriculum <ArrowUpRight className="size-3.5" aria-hidden/>
        </Link>
        <ActionButton disabled={busy} onClick={onEdit}>Edit</ActionButton>
        {course.status === "DRAFT" ? <ActionButton variant="primary" disabled={busy} onClick={() => onAction("publish")}>Publish</ActionButton> : null}
        {course.status === "PUBLISHED" ? <ActionButton disabled={busy} onClick={() => onAction("unpublish")}>Unpublish</ActionButton> : null}
        {course.status !== "ARCHIVED" ? <ActionButton disabled={busy} onClick={() => onAction("archive")}>Archive</ActionButton> : null}
        <ActionButton variant="danger" disabled={busy} onClick={() => onAction("delete")}>Delete</ActionButton>
      </div>
    </li>
  );
}
