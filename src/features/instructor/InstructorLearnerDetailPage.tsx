"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Users,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { getInstructorStudent } from "@/features/instructor/api";

function dateLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

export function InstructorLearnerDetailPage({ studentId }: { studentId: string }) {
  const studentQuery = useQuery({
    queryKey: ["instructor", "learners", studentId],
    queryFn: () => getInstructorStudent(studentId),
    staleTime: 30_000,
    retry: 1,
  });

  if (studentQuery.isPending) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="h-7 w-40 animate-pulse rounded bg-secondary" />
        <div className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (studentQuery.isError || !studentQuery.data) {
    return (
      <div className="mx-auto max-w-6xl">
        <Panel>
          <div className="py-10 text-center">
            <h1 className="text-base font-semibold text-foreground">Learner unavailable</h1>
            <p role="alert" className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              This learner could not be loaded. They may no longer belong to one of your assigned courses or cohorts.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={() => void studentQuery.refetch()} className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">Try again</button>
              <Link href="/instructor/learners" className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Back to learners</Link>
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  const student = studentQuery.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Learners / Profile"
          title={student.name}
          description="Learner information and learning records visible within your assigned teaching scope."
          actions={
            <Link href="/instructor/learners" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft className="size-4" aria-hidden /> Learner directory
            </Link>
          }
        />
      </Reveal>

      <Reveal i={1}>
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start gap-4">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-secondary text-lg font-semibold text-secondary-foreground">
              {student.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L"}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-foreground">{student.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{student.email}</p>
              {student.phone ? <p className="mt-1 text-sm text-muted-foreground">{student.phone}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {student.studentProfile?.studentCode ? <span className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">ID: {student.studentProfile.studentCode}</span> : null}
                {student.studentProfile ? <span className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">Profile {student.studentProfile.status.toLowerCase()}</span> : null}
              </div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Course enrolments</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{student.enrollments.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Cohort memberships</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{student.studentProfile?.cohortMemberships.length ?? 0}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-border bg-background p-3 sm:col-span-1">
              <p className="text-xs text-muted-foreground">Joined Pathfinder</p>
              <p className="mt-2 text-sm font-semibold text-foreground">{dateLabel(student.createdAt)}</p>
            </div>
          </div>
        </section>
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal i={2}>
          <Panel title="Course learning">
            {student.enrollments.length ? (
              <ul className="divide-y divide-border">
                {student.enrollments.map((enrollment) => (
                  <li key={enrollment.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><BookOpen className="size-4" aria-hidden /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{enrollment.course.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{enrollment.course.code || "Course"} · {enrollment.status.toLowerCase().replaceAll("_", " ")}</p>
                        <div className="mt-3 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, enrollment.progressPercentage))}%` }} /></div>
                          <span className="text-xs tabular-nums text-muted-foreground">{Math.round(enrollment.progressPercentage)}%</span>
                        </div>
                        <p className="mt-2 text-[11px] text-muted-foreground">Started {dateLabel(enrollment.startedAt)} · Expires {dateLabel(enrollment.expiresAt)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-8 text-center">
                <BookOpen className="mx-auto size-5 text-muted-foreground" aria-hidden />
                <p className="mt-2 text-sm text-muted-foreground">No course enrolments in your teaching scope.</p>
              </div>
            )}
          </Panel>
        </Reveal>

        <Reveal i={3}>
          <Panel title="Cohort memberships">
            {student.studentProfile?.cohortMemberships.length ? (
              <ul className="divide-y divide-border">
                {student.studentProfile.cohortMemberships.map((membership) => (
                  <li key={membership.id} className="flex items-start gap-3 py-4 first:pt-1 last:pb-1">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Users className="size-4" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">{membership.cohort.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{membership.cohort.status.toLowerCase()} · membership {membership.status.toLowerCase()}</p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"><CalendarDays className="size-3" aria-hidden />Joined {dateLabel(membership.joinedAt)} · Expires {dateLabel(membership.expiresAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-8 text-center">
                <GraduationCap className="mx-auto size-5 text-muted-foreground" aria-hidden />
                <p className="mt-2 text-sm text-muted-foreground">No cohort memberships in your teaching scope.</p>
              </div>
            )}
          </Panel>
        </Reveal>
      </div>
    </div>
  );
}
