"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Clock3,
  GraduationCap,
  Layers3,
  PlayCircle,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { getInstructorCourse } from "@/features/instructor/api";

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "Not set";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

export function InstructorCourseDetailPage({ courseId }: { courseId: string }) {
  const courseQuery = useQuery({
    queryKey: ["instructor", "courses", courseId],
    queryFn: () => getInstructorCourse(courseId),
    staleTime: 60_000,
    retry: 1,
  });

  if (courseQuery.isPending) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="h-7 w-40 animate-pulse rounded bg-secondary" />
        <div className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-72 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (courseQuery.isError || !courseQuery.data) {
    return (
      <div className="mx-auto max-w-6xl">
        <Panel>
          <div className="py-10 text-center">
            <h1 className="text-base font-semibold text-foreground">Course unavailable</h1>
            <p role="alert" className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              This course could not be loaded. It may have been removed or may no longer be assigned to your account.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => void courseQuery.refetch()}
                className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                Try again
              </button>
              <Link
                href="/instructor/courses"
                className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
              >
                Back to courses
              </Link>
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  const course = courseQuery.data;
  const topicCount = course.modules.reduce((total, module) => total + module.topics.length, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="My courses / Course overview"
          title={course.title}
          description={course.description || "Review the curriculum and learning structure for this assigned course."}
          actions={
            <Link
              href="/instructor/courses"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4" aria-hidden />
              All courses
            </Link>
          }
        />
      </Reveal>

      <Reveal i={1}>
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {course.code ? (
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{course.code}</span>
                ) : null}
                <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {course.status.toLowerCase().replaceAll("_", " ")}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {course.level.toLowerCase().replaceAll("_", " ")} · Updated {new Date(course.updatedAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}
              </p>
            </div>
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
              <BookOpen className="size-5" aria-hidden />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Modules</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{course.modules.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">Topics</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{topicCount}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-border bg-background p-3 sm:col-span-1">
              <p className="text-xs text-muted-foreground">Enrolments</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{course._count.enrollments.toLocaleString("en-NG")}</p>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal i={2}>
        <Panel
          title="Course curriculum"
          action={
            <span className="text-xs text-muted-foreground">
              {formatDuration(course.totalDurationSeconds)} total
            </span>
          }
        >
          {course.modules.length ? (
            <ol className="divide-y divide-border">
              {course.modules.map((module, moduleIndex) => (
                <li key={module.id} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-xs font-semibold tabular-nums text-secondary-foreground">
                      {String(moduleIndex + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">{module.title}</h3>
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock3 className="size-3.5" aria-hidden />
                          {formatDuration(module.totalDurationSeconds)}
                        </span>
                      </div>
                      {module.topics.length ? (
                        <ol className="mt-3 space-y-2 border-l border-border pl-4">
                          {module.topics.map((topic, topicIndex) => (
                            <li key={topic.id} className="flex items-center justify-between gap-3 text-sm">
                              <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                                <PlayCircle className="size-3.5 shrink-0" aria-hidden />
                                <span className="truncate">{topicIndex + 1}. {topic.title}</span>
                              </span>
                              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                {formatDuration(topic.durationSeconds)}
                              </span>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">No topics in this module yet.</p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="grid justify-items-center py-10 text-center">
              <Layers3 className="size-6 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm font-medium text-foreground">Curriculum not available yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Modules added to this course will appear here.</p>
            </div>
          )}
        </Panel>
      </Reveal>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <GraduationCap className="size-3.5" aria-hidden />
        Learner and curriculum access is limited to your assigned teaching scope.
      </p>
    </div>
  );
}
