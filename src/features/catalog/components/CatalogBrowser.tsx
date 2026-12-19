"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  GraduationCap,
  RefreshCw,
  Search,
  Award,
  X,
} from "lucide-react";
import { courseApi } from "@/lib/courses";
import { programApi } from "@/features/catalog/api";
import type { CourseCatalogItem } from "@/types/catalog";
import type { ProgramCatalogItem } from "@/types/catalog";

type CatalogKind = "programs" | "courses";

const LEVELS = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
  { value: "PROFESSIONAL", label: "Professional" },
] as const;

function formatPrice(amount: string | number, code: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function formatLearningDuration(seconds: number) {
  if (!seconds || seconds <= 0) return null;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours === 0) return `${minutes} min learning`;
  if (minutes === 0) return `${hours} hr learning`;
  return `${hours} hr ${minutes} min learning`;
}

function formatAccessDuration(days: number | null) {
  if (days === null) return "Lifetime access";
  if (days === 1) return "1 day access";
  if (days < 30) return `${days} days access`;
  if (days % 365 === 0) {
    const years = days / 365;
    return `${years} year${years === 1 ? "" : "s"} access`;
  }
  if (days % 30 === 0) {
    const months = days / 30;
    return `${months} month${months === 1 ? "" : "s"} access`;
  }
  return `${days} days access`;
}

function CatalogState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center border-y border-border px-6 py-16 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
        <BookOpen className="size-5" aria-hidden />
      </div>
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

function ProgramCard({ program }: { program: ProgramCatalogItem }) {
  return (
    <Link
      href={`/programs/${program.slug}`}
      className="group flex h-full flex-col border-b border-border py-6 transition-colors hover:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
          <GraduationCap className="size-5" aria-hidden />
        </span>
        <span className="text-xs text-muted-foreground">Learning pathway</span>
      </div>
      <h2 className="mt-6 font-display text-xl font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
        {program.title}
      </h2>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{program.description}</p>
      <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
        Explore programme <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}

function CourseCard({ course, href }: { course: CourseCatalogItem; href: string }) {
  const pricings = course.pricings;
  const learningDuration = formatLearningDuration(course.totalDurationSeconds);
  const programs = course.programs.map((item) => item.program.title);
  const visiblePricings = pricings.slice(0, 2);

  return (
    <article className="group flex h-full min-w-0 flex-col border-b border-border py-6">
      <Link
        href={href}
        aria-label={`View ${course.title}`}
        className="relative block aspect-[16/9] overflow-hidden rounded-xl bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {course.thumbnail ? (
          <Image
            src={course.thumbnail}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            unoptimized
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-brand-600">
            <BookOpen className="size-9" aria-hidden />
          </div>
        )}
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        <span>{course.level.toLowerCase()}</span>
        {programs.length > 0 ? (
          <>
            <span aria-hidden>·</span>
            <span className="max-w-full truncate">{programs.join(" / ")}</span>
          </>
        ) : null}
      </div>

      <Link href={href} className="mt-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <h2 className="font-display text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
          {course.title}
        </h2>
      </Link>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{course.description}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {learningDuration ? (
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3.5" aria-hidden />
            {learningDuration}
          </span>
        ) : null}
        {course.issuesCertificate ? (
          <span className="inline-flex items-center gap-1.5">
            <Award className="size-3.5" aria-hidden />
            Certificate
          </span>
        ) : null}
      </div>

      <div className="mt-auto border-t border-border/70 pt-4 mt-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Available access plans
          </span>
          {pricings.length > 2 ? (
            <span className="text-[11px] text-muted-foreground">+{pricings.length - 2} more</span>
          ) : null}
        </div>

        {visiblePricings.length > 0 ? (
          <ul className="space-y-2">
            {visiblePricings.map((pricing) => (
              <li key={pricing.id} className="flex min-w-0 items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-foreground">
                    {pricing.name || "Course access"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatAccessDuration(pricing.accessDurationDays)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                  {pricing.isFree ? "Free" : formatPrice(pricing.price, pricing.currency)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Contact us for pricing details.</p>
        )}

        <Link
          href={href}
          className="mt-4 inline-flex w-full items-center justify-between rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          View course details
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export function CatalogBrowser({
  kind,
  basePath,
}: {
  kind: CatalogKind;
  basePath?: string;
}) {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [programSlug, setProgramSlug] = useState("all");
  const deferredSearch = useDeferredValue(search.trim());
  const isPrograms = kind === "programs";

  const programsQuery = useQuery({
    queryKey: ["catalog", "programs", deferredSearch],
    queryFn: () => programApi.list({ search: deferredSearch, perPage: 24 }),
    enabled: isPrograms,
    staleTime: 60_000,
  });

  const coursesQuery = useQuery({
    queryKey: ["catalog", "courses", deferredSearch],
    queryFn: () =>
      courseApi.list({
        page: 1,
        perPage: 24,
        search: deferredSearch,
        status: "PUBLISHED",
      }),
    enabled: !isPrograms,
    staleTime: 60_000,
  });

  const isPending = isPrograms ? programsQuery.isPending : coursesQuery.isPending;
  const isError = isPrograms ? programsQuery.isError : coursesQuery.isError;
  const programs = programsQuery.data?.data ?? [];
  const courses = coursesQuery.data?.data ?? [];

  const programOptions = useMemo(() => {
    const unique = new Map<string, string>();
    courses.forEach((course) => {
      course.programs.forEach(({ program }) => unique.set(program.slug, program.title));
    });
    return [...unique.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [courses]);

  const filteredCourses = useMemo(
    () =>
      courses.filter((course) => {
        if (level !== "all" && course.level !== level) return false;
        if (
          programSlug !== "all" &&
          !course.programs.some(({ program }) => program.slug === programSlug)
        ) {
          return false;
        }
        return true;
      }),
    [courses, level, programSlug],
  );

  const hasActiveFilters = level !== "all" || programSlug !== "all";
  const clearFilters = () => {
    setLevel("all");
    setProgramSlug("all");
    setSearch("");
  };
  const hasResults = isPrograms ? programs.length > 0 : filteredCourses.length > 0;

  return (
    <div>
      <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="pf-eyebrow">{isPrograms ? "Learning pathways" : "Course catalogue"}</p>
          <h1 className="mt-3 font-display text-headline font-semibold tracking-tight">
            {isPrograms ? "Find your programme." : "Build your next skill."}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
            {isPrograms
              ? "Explore structured accounting and professional learning pathways from Accountant Pathfinder."
              : "Explore professional courses, compare course fees and access periods, and choose the right next step."}
          </p>
        </div>
        <label className="relative block w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <span className="sr-only">Search {kind}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={isPrograms ? "Search programmes" : "Search courses"}
            className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>

      {!isPrograms ? (
        <div className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <label className="sr-only" htmlFor="catalog-level">Filter by level</label>
            <select
              id="catalog-level"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All levels</option>
              {LEVELS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="catalog-program">Filter by programme</label>
            <select
              id="catalog-program"
              value={programSlug}
              onChange={(event) => setProgramSlug(event.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All programmes</option>
              {programOptions.map(([slug, title]) => (
                <option key={slug} value={slug}>{title}</option>
              ))}
            </select>
          </div>
          <div className="flex min-h-10 items-center justify-between gap-3 sm:justify-end">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {isPending ? "Loading courses…" : `${filteredCourses.length} courses`}
            </p>
            {hasActiveFilters || search ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <X className="size-3.5" aria-hidden />
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {isPending ? (
        <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading catalogue">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="animate-pulse border-b border-border py-6">
              <div className="aspect-[16/9] rounded-xl bg-secondary" />
              <div className="mt-5 h-4 w-2/3 rounded bg-secondary" />
              <div className="mt-3 h-3 w-full rounded bg-secondary" />
              <div className="mt-2 h-3 w-4/5 rounded bg-secondary" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <CatalogState
          title="We couldn't load the catalogue"
          description="The catalogue service did not respond. Check your connection and try again."
          action={
            <button
              type="button"
              onClick={() => void (isPrograms ? programsQuery.refetch() : coursesQuery.refetch())}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <RefreshCw className="size-4" aria-hidden /> Try again
            </button>
          }
        />
      ) : hasResults ? (
        <>
          {isPrograms ? (
            <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => <ProgramCard key={program.id} program={program} />)}
            </div>
          ) : (
            <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  href={basePath ? `${basePath}/${course.slug}` : `/courses/${course.slug}`}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <CatalogState
          title={deferredSearch || hasActiveFilters ? "No matching courses" : "Nothing published yet"}
          description={
            deferredSearch || hasActiveFilters
              ? "Try another search term or adjust the level and programme filters."
              : "There are no published items available right now. Please check back soon."
          }
          action={
            deferredSearch || hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Clear search and filters
              </button>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
