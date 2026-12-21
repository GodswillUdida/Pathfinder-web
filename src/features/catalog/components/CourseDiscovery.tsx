"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { BookOpen, Search, SlidersHorizontal, X, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { courseApi } from "@/lib/courses";
import { LEVEL_OPTIONS, isLevelValue } from "@/lib/format";
import { programApi } from "@/features/catalog/api";
import { CatalogState } from "@/features/catalog/components/CatalogState";
import type { CourseCatalogItem } from "@/types/catalog";
import { PublicCourseCard } from "./PublicCourseCard";

const PAGE_SIZE = 24;

function CourseGridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading courses">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="aspect-[16/10] animate-pulse bg-muted motion-reduce:animate-none" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="mt-6 h-14 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CourseDiscoverySkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 sm:space-y-10" aria-busy="true" aria-label="Loading course catalogue">
      <div className="rounded-2xl border border-border bg-muted/30 px-5 py-8 sm:px-8 sm:py-10">
        <div className="h-7 w-48 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
        <div className="mt-6 h-12 max-w-xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="mt-3 h-5 max-w-lg animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="mt-7 h-12 max-w-2xl animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
      <div className="space-y-5">
        <div className="h-8 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-28 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
        <CourseGridSkeleton />
      </div>
    </div>
  );
}

export function CourseDiscovery() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const querySearch = params.get("q") ?? "";
  const rawLevel = params.get("level") ?? "all";
  const level = isLevelValue(rawLevel) ? rawLevel : "all";
  const programmeSlug = params.get("programme") ?? "all";
  const [searchDraft, setSearchDraft] = useState({ source: querySearch, value: querySearch });
  const searchInput = searchDraft.source === querySearch ? searchDraft.value : querySearch;
  const search = useDebouncedValue(searchInput.trim(), 250);

  const updateParams = useCallback(
    (patch: Record<string, string | null>, mode: "push" | "replace" = "push") => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (!value || value === "all") next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      const href = query ? `${pathname}?${query}` : pathname;
      if (mode === "replace") router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [params, pathname, router],
  );

  useEffect(() => {
    if (search !== querySearch.trim()) {
      updateParams({ q: search || null }, "replace");
    }
  }, [search, querySearch, updateParams]);

  const programsQuery = useQuery({
    queryKey: ["catalog", "programs", "course-filter"],
    queryFn: () => programApi.list({ perPage: PAGE_SIZE }),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  const programs = programsQuery.data?.data ?? [];
  const selectedProgramme = programmeSlug === "all" ? undefined : programs.find((item) => item.slug === programmeSlug);
  const waitingForProgramme = programmeSlug !== "all" && programsQuery.isPending;
  const levelFilter = level === "all" ? undefined : level;

  const coursesQuery = useInfiniteQuery({
    queryKey: ["catalog", "courses", { search, level: levelFilter ?? null, programId: selectedProgramme?.id ?? null }],
    queryFn: ({ pageParam }) => courseApi.list({
      page: pageParam,
      perPage: PAGE_SIZE,
      search,
      status: "PUBLISHED",
      level: levelFilter,
      programId: selectedProgramme?.id,
    }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => lastPage.meta?.hasMore ? pages.length + 1 : undefined,
    enabled: !waitingForProgramme,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const courses = useMemo(() => {
    const unique = new Map<string, CourseCatalogItem>();
    coursesQuery.data?.pages.forEach((page) => page.data.forEach((course) => unique.set(course.id, course)));
    return [...unique.values()];
  }, [coursesQuery.data]);

  const totalCourses = coursesQuery.data?.pages[0]?.meta?.total ?? courses.length;
  const isPending = coursesQuery.isPending || waitingForProgramme;
  const isError = coursesQuery.isError && !coursesQuery.data;
  const hasFilters = Boolean(searchInput.trim()) || level !== "all" || programmeSlug !== "all";

  const clearFilters = () => {
    setSearchDraft({ source: querySearch, value: "" });
    updateParams({ q: null, level: null, programme: null });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 sm:space-y-10">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-muted/30 px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <BookOpen className="size-3.5" aria-hidden="true" />
            Learn with Accountant Pathfinder
          </div>
          <h1 className="mt-5 max-w-2xl text-balance font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Find the course that moves you forward.
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            Explore practical accounting and professional learning. Compare course content, access options and fees before you choose.
          </p>

          <div className="mt-7 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <label htmlFor="public-course-search" className="sr-only">Search courses</label>
              <Input
                id="public-course-search"
                type="search"
                inputMode="search"
                autoComplete="off"
                placeholder="Search by course name or keyword"
                value={searchInput}
                onChange={(event) => setSearchDraft({ source: querySearch, value: event.target.value })}
                className="h-12 rounded-lg bg-background pl-10 pr-10 text-base"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchDraft({ source: querySearch, value: "" })}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <a href="#course-results" className="inline-flex h-12 shrink-0 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              Browse courses
            </a>
          </div>
        </div>
      </header>

      <section aria-labelledby="course-results-heading" className="space-y-5" id="course-results">
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Course catalogue</p>
            <h2 id="course-results-heading" className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Explore all courses
            </h2>
          </div>
          <p className="text-sm tabular-nums text-muted-foreground" role="status" aria-live="polite">
            {isPending ? "Loading courses…" : `${totalCourses.toLocaleString("en-NG")} ${totalCourses === 1 ? "course" : "courses"} available`}
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
            Refine your search
          </div>
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
            <div className="min-w-0">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Level</p>
              <div role="group" aria-label="Filter by level" className="flex flex-wrap gap-2">
                {[{ value: "all", label: "All levels" }, ...LEVEL_OPTIONS].map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={level === option.value ? "default" : "outline"}
                    aria-pressed={level === option.value}
                    onClick={() => updateParams({ level: option.value })}
                    className="min-h-9 rounded-full px-3.5"
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="min-w-0">
              <label htmlFor="course-programme-filter" className="mb-2 block text-xs font-medium text-muted-foreground">
                Programme
              </label>
              <select
                id="course-programme-filter"
                value={selectedProgramme?.slug ?? "all"}
                onChange={(event) => updateParams({ programme: event.target.value })}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All programmes</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.slug}>{program.title}</option>
                ))}
              </select>
            </div>
          </div>
          {hasFilters ? (
            <div className="flex justify-end border-t border-border pt-3">
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="h-9">
                <X className="mr-1.5 size-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            </div>
          ) : null}
        </div>

        <div aria-busy={isPending || coursesQuery.isPlaceholderData} className="space-y-5">
          {isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading courses"><CourseGridSkeleton /></div>
          ) : isError ? (
            <CatalogState
              title="We couldn’t load the courses"
              description="The catalogue service didn’t respond. Check your connection and try again."
              action={
                <Button type="button" onClick={() => void coursesQuery.refetch()} className="h-10">
                  <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                  Try again
                </Button>
              }
            />
          ) : courses.length > 0 ? (
            <>
              <div className={coursesQuery.isPlaceholderData ? "grid gap-5 opacity-60 transition-opacity sm:grid-cols-2 xl:grid-cols-3" : "grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3"}>
                {courses.map((course) => <PublicCourseCard key={course.id} course={course} />)}
              </div>
              {coursesQuery.hasNextPage ? (
                <div className="flex flex-col items-center gap-3 pt-3">
                  {coursesQuery.isFetchNextPageError ? (
                    <p className="text-sm text-destructive" role="alert">We couldn’t load more courses. Try again.</p>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 min-w-40"
                    disabled={coursesQuery.isFetchingNextPage}
                    onClick={() => void coursesQuery.fetchNextPage()}
                  >
                    {coursesQuery.isFetchingNextPage ? (
                      <><Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />Loading</>
                    ) : coursesQuery.isFetchNextPageError ? "Try again" : "Load more courses"}
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <CatalogState
              title={hasFilters ? "No courses match your search" : "No courses published yet"}
              description={hasFilters ? "Try another keyword or clear one or more filters." : "There are no published courses available right now. Please check back soon."}
              action={hasFilters ? (
                <Button type="button" variant="outline" onClick={clearFilters} className="h-10">Clear search and filters</Button>
              ) : undefined}
            />
          )}
        </div>
      </section>
    </div>
  );
}
