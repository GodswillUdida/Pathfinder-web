"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  getInstructorCohort,
  getInstructorCohortStudents,
} from "@/features/instructor/api";

const PAGE_SIZE = 20;

function dateLabel(value: string | null) {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not scheduled"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

export function InstructorCohortDetailPage({ cohortId }: { cohortId: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const cohortQuery = useQuery({
    queryKey: ["instructor", "cohorts", cohortId],
    queryFn: () => getInstructorCohort(cohortId),
    staleTime: 60_000,
    retry: 1,
  });

  const studentsQuery = useQuery({
    queryKey: ["instructor", "cohorts", cohortId, "students", { page, search, status }],
    queryFn: () => getInstructorCohortStudents({
      cohortId,
      page,
      limit: PAGE_SIZE,
      search,
      status: status || undefined,
    }),
    staleTime: 30_000,
    retry: 1,
  });

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
  }

  if (cohortQuery.isPending) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="h-7 w-40 animate-pulse rounded bg-secondary" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-72 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (cohortQuery.isError || !cohortQuery.data) {
    return (
      <div className="mx-auto max-w-6xl">
        <Panel>
          <div className="py-10 text-center">
            <h1 className="text-base font-semibold text-foreground">Cohort unavailable</h1>
            <p role="alert" className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              This cohort could not be loaded. It may have been removed or may no longer be assigned to your account.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={() => void cohortQuery.refetch()} className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">Try again</button>
              <Link href="/instructor/cohorts" className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Back to cohorts</Link>
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  const cohort = cohortQuery.data;
  const students = studentsQuery.data?.students ?? [];
  const meta = studentsQuery.data?.meta;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="My cohorts / Cohort overview"
          title={cohort.name}
          description={cohort.description || "Review this assigned teaching group and its learner roster."}
          actions={
            <Link href="/instructor/cohorts" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft className="size-4" aria-hidden /> All cohorts
            </Link>
          }
        />
      </Reveal>

      <Reveal i={1}>
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{cohort.slug}</span>
            <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{cohort.status.toLowerCase()}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Members</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{cohort._count.members}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Courses</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{cohort._count.courses}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Start date</p>
              <p className="mt-2 text-sm font-semibold text-foreground">{dateLabel(cohort.startsAt)}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">End date</p>
              <p className="mt-2 text-sm font-semibold text-foreground">{dateLabel(cohort.endsAt)}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {cohort.centre ? <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden />{cohort.centre}</span> : null}
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" aria-hidden />Completion policy: {cohort.completionPolicy.toLowerCase().replaceAll("_", " ")}</span>
          </div>
        </section>
      </Reveal>

      <Reveal i={2}>
        <Panel title="Assigned courses">
          {cohort.courses.length ? (
            <ul className="flex flex-wrap gap-2">
              {cohort.courses.map(({ course }) => (
                <li key={course.id} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
                  <span className="font-medium text-foreground">{course.title}</span>
                  {course.code ? <span className="ml-2 text-xs text-muted-foreground">{course.code}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">No courses are linked to this cohort yet.</p>
          )}
        </Panel>
      </Reveal>

      <Reveal i={3}>
        <Panel title="Learner roster">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-xs text-muted-foreground">{meta ? `${meta.total} matching members` : "Members assigned to this cohort"}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => changeSearch(event.target.value)}
                  placeholder="Search learners..."
                  aria-label="Search cohort learners"
                  className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <select
                value={status}
                onChange={(event) => changeStatus(event.target.value)}
                aria-label="Filter membership status"
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="EXPIRED">Expired</option>
                <option value="COMPLETED">Completed</option>
                <option value="REMOVED">Removed</option>
              </select>
            </div>
          </div>

          {studentsQuery.isPending ? (
            <div className="space-y-3 py-4" role="status">
              {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-secondary" />)}
            </div>
          ) : studentsQuery.isError ? (
            <div className="py-8 text-center">
              <p role="alert" className="text-sm text-muted-foreground">We couldn’t load this cohort’s roster.</p>
              <button type="button" onClick={() => void studentsQuery.refetch()} className="mt-3 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">Try again</button>
            </div>
          ) : students.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[38rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Learner</th>
                    <th className="pb-3 pr-4 font-medium">Student ID</th>
                    <th className="pb-3 pr-4 font-medium">Membership</th>
                    <th className="pb-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {students.map((membership) => (
                    <tr key={membership.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-foreground">{membership.student.user.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{membership.student.user.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">{membership.student.studentCode || "—"}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{membership.status.toLowerCase()}</span>
                      </td>
                      <td className="py-3 text-xs text-muted-foreground">{dateLabel(membership.joinedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid justify-items-center py-10 text-center">
              <Users className="size-6 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm font-medium text-foreground">No learners found</p>
              <p className="mt-1 text-sm text-muted-foreground">{search || status ? "Adjust your filters and try again." : "Learners who join this cohort will appear here."}</p>
            </div>
          )}

          {meta && meta.pages > 1 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Page {meta.page} of {meta.pages}</p>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1 || studentsQuery.isFetching} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
                  <ArrowLeft className="size-4" aria-hidden /> Previous
                </button>
                <button type="button" disabled={!meta.hasMore || studentsQuery.isFetching} onClick={() => setPage((current) => current + 1)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
                  Next <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          ) : null}
        </Panel>
      </Reveal>
    </div>
  );
}
