"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock3,
  GraduationCap,
  Search,
  Users,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { getInstructorCourses } from "@/features/instructor/api";

const PAGE_SIZE = 12;

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "Duration not set";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

function statusLabel(status: string) {
  return status.toLowerCase().replaceAll("_", " ");
}

export function InstructorCoursesPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const coursesQuery = useQuery({
    queryKey: ["instructor", "courses", { page, search }],
    queryFn: () => getInstructorCourses({ page, limit: PAGE_SIZE, search }),
    staleTime: 60_000,
    retry: 1,
  });

  const result = coursesQuery.data;
  const courses = result?.courses ?? [];
  const meta = result?.meta;

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Teaching"
          title="My courses"
          description="Courses assigned directly to you or through your teaching cohorts."
          actions={
            <Link
              href="/instructor"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Overview
            </Link>
          }
        />
      </Reveal>

      <Reveal i={1}>
        <Panel>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Assigned courses</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {meta ? `${meta.total} course${meta.total === 1 ? "" : "s"} assigned` : "Your teaching assignments"}
              </p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="Search courses..."
                aria-label="Search assigned courses"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>
        </Panel>
      </Reveal>

      {coursesQuery.isPending ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading courses">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-44 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : coursesQuery.isError ? (
        <Panel>
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-muted-foreground">
              We couldn’t load your assigned courses.
            </p>
            <button
              type="button"
              onClick={() => void coursesQuery.refetch()}
              className="mt-3 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Try again
            </button>
          </div>
        </Panel>
      ) : courses.length === 0 ? (
        <Panel>
          <div className="grid justify-items-center py-12 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-secondary text-secondary-foreground">
              <BookOpen className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 text-sm font-semibold text-foreground">
              {search ? "No matching courses" : "No courses assigned yet"}
            </h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
              {search
                ? "Try another title or course code."
                : "When an administrator assigns you to a course or cohort, it will appear here."}
            </p>
            {search ? (
              <button
                type="button"
                onClick={() => updateSearch("")}
                className="mt-4 text-sm font-semibold text-primary hover:underline"
              >
                Clear search
              </button>
            ) : null}
          </div>
        </Panel>
      ) : (
        <>
          <Reveal i={2}>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/instructor/courses/${course.id}`}
                  className="group flex min-h-48 flex-col rounded-xl border border-border bg-card p-4 outline-none transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                      <BookOpen className="size-[18px]" aria-hidden />
                    </span>
                    <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {statusLabel(course.status)}
                    </span>
                  </div>
                  <div className="mt-4 min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {course.code || course.level.replaceAll("_", " ")}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:text-primary">
                      {course.title}
                    </h3>
                    {course.description ? (
                      <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
                        {course.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="size-3.5" aria-hidden />
                      {formatDuration(course.totalDurationSeconds)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="size-3.5" aria-hidden />
                      {course.level.toLowerCase().replaceAll("_", " ")}
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1 font-semibold text-primary">
                      View course <ArrowRight className="size-3.5" aria-hidden />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>

          {meta && meta.pages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Page {meta.page} of {meta.pages} · {meta.total} courses
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || coursesQuery.isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                >
                  <ArrowLeft className="size-4" aria-hidden /> Previous
                </button>
                <button
                  type="button"
                  disabled={!meta.hasMore || coursesQuery.isFetching}
                  onClick={() => setPage((current) => current + 1)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                >
                  Next <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
