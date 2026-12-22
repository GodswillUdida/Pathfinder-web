"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import { useAuth } from "@/context/AuthContext";
import { EnrollmentListItem } from "@/types";

const PAGE_SIZE = 20;
type LearningFilter = "all" | "in-progress" | "completed";

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function CourseRow({ enrollment }: { enrollment: EnrollmentListItem }) {
  const course = enrollment.course;
  const progress = Math.min(100, Math.max(0, enrollment.progressPercentage));
  const completed = Boolean(enrollment.completedAt);
  const statusLabel = !enrollment.hasAccess
    ? "Access unavailable"
    : completed
      ? "Completed"
      : progress > 0
        ? "In progress"
        : "Not started";

  return (
    <article className="grid gap-4 border-b border-border py-5 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-secondary sm:w-[88px]">
        {course.thumbnail ? (
          <Image
            src={course.thumbnail}
            alt=""
            fill
            sizes="88px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="grid size-full place-items-center text-muted-foreground">
            <BookOpen className="size-6" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-base font-semibold tracking-tight">
            {course.title}
          </h2>
          <span
            className={
              !enrollment.hasAccess
                ? "rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"
                : completed
                  ? "rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success"
                  : "rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
            }
          >
            {statusLabel}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap className="size-3.5" />
            {enrollment.pricing?.name || "Course access"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3.5" />
            {enrollment.expiresAt
              ? "Expires " + dateLabel(enrollment.expiresAt)
              : "No expiry date"}
          </span>
          <span>{progress}% complete</span>
        </div>
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"
          role="progressbar"
          aria-label={course.title + " progress"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: progress + "%" }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <span className="text-xs text-muted-foreground">
          Added {dateLabel(enrollment.startedAt)}
        </span>
        <Link
          href={
            enrollment.hasAccess
              ? "/learn/" + course.slug
              : "/dashboard/explore/" + course.slug
          }
          aria-label={
            (enrollment.hasAccess ? "Continue " : "View details for ") +
            course.title
          }
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted"
        >
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}

export function MyLearningDashboard() {
  const { user, isAuthenticated, hydrated } = useAuth();
  const [filter, setFilter] = useState<LearningFilter>("all");
  const query = useInfiniteQuery({
    queryKey: ["learner", "enrollments", user?.id],
    queryFn: ({ pageParam }) =>
      enrollmentApi.listMine({ limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const meta = lastPage.meta;
      return meta?.hasMore ? meta.offset + meta.limit : undefined;
    },
    enabled: hydrated && isAuthenticated,
    staleTime: 30_000,
  });

  if (!hydrated)
    return (
      <div className="mx-auto max-w-5xl animate-pulse py-16">
        <div className="h-3 w-24 rounded bg-secondary" />
        <div className="mt-4 h-10 w-64 rounded bg-secondary" />
        <div className="mt-10 h-24 rounded-xl bg-secondary" />
      </div>
    );

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <p className="pf-eyebrow">Learner workspace</p>
        <h1 className="mt-3 font-display text-title font-semibold">
          Sign in to view your learning.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Your purchased and assigned course access is linked to your Pathfinder
          account.
        </p>
        <Link
          href="/login?next=%2Fmy-learning"
          className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (query.isPending)
    return (
      <div className="mx-auto max-w-5xl animate-pulse py-16">
        <div className="h-3 w-24 rounded bg-secondary" />
        <div className="mt-4 h-10 w-64 rounded bg-secondary" />
        <div className="mt-10 space-y-4">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-28 rounded-xl bg-secondary" />
          ))}
        </div>
      </div>
    );

  if (query.isError)
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <h1 className="font-display text-title font-semibold">
          We couldn’t load your courses.
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Check your connection and try again.
        </p>
        <Button className="mt-6" onClick={() => void query.refetch()}>
          <RefreshCw className="size-4" /> Try again
        </Button>
      </div>
    );

  const enrollments = query.data.pages.flatMap((page) => page.data ?? []);
  const total = query.data.pages[0]?.meta?.total ?? enrollments.length;
  const filteredEnrollments = enrollments.filter((enrollment) => {
    if (filter === "completed") return Boolean(enrollment.completedAt);
    if (filter === "in-progress")
      return (
        enrollment.hasAccess &&
        !enrollment.completedAt &&
        enrollment.progressPercentage > 0
      );
    return true;
  });
  const filters: Array<{ value: LearningFilter; label: string }> = [
    { value: "all", label: "All courses" },
    { value: "in-progress", label: "In progress" },
    { value: "completed", label: "Completed" },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <header className="border-b border-border pb-7">
        <p className="pf-eyebrow">Learner workspace</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-display font-semibold tracking-tight">
              My learning
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Your purchased and assigned course entitlements and progress.
            </p>
          </div>
          <Link
            href="/dashboard/explore"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            Browse courses <ArrowRight className="size-4" />
          </Link>
        </div>
      </header>

      {enrollments.length === 0 ? (
        <div className="py-20 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-muted-foreground">
            <BookOpen className="size-6" />
          </span>
          <h2 className="mt-5 font-display text-title font-semibold">
            Your learning starts here.
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Once you purchase a course or receive a course assignment, it will
            appear here.
          </p>
          <Link
            href="/dashboard/explore"
            className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Explore courses
          </Link>
        </div>
      ) : (
        <section className="pt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold">
              Your courses{" "}
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                ({total})
              </span>
            </h2>
            <div
              className="flex flex-wrap gap-1 rounded-lg border border-border p-1"
              aria-label="Filter courses"
            >
              {filters.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  className={
                    filter === option.value
                      ? "rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                      : "rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {filteredEnrollments.length > 0 ? (
            <div className="mt-3 border-t border-border">
              {filteredEnrollments.map((enrollment) => (
                <CourseRow key={enrollment.id} enrollment={enrollment} />
              ))}
            </div>
          ) : (
            <div className="mt-3 border-y border-border py-12 text-center">
              <h3 className="font-display text-base font-semibold">
                No courses in this view
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {filter === "completed"
                  ? "Completed courses will appear here."
                  : "Courses with recorded learning progress will appear here."}
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-4 text-sm font-semibold text-primary hover:underline"
              >
                Show all courses
              </button>
            </div>
          )}
          {query.hasNextPage ? (
            <div className="pt-7 text-center">
              <Button
                variant="outline"
                onClick={() => void query.fetchNextPage()}
                disabled={query.isFetchingNextPage}
              >
                {query.isFetchingNextPage
                  ? "Loading courses…"
                  : "Load more courses"}
              </Button>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
