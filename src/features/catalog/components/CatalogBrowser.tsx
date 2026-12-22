"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import {
  BookOpen,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { Button } from "@/components/ui cpoy 1/button";
import { Input } from "@/components/ui cpoy 1/input";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { courseApi } from "@/lib/courses";
import { LEVEL_OPTIONS, isLevelValue } from "@/lib/format";
import { programApi } from "@/features/catalog/api";
import { cn } from "@/lib/utils";
import { CatalogSkeleton, CatalogState } from "./CatalogState";
import { CourseCard } from "./CourseCard";
import { ProgramCard } from "./ProgramCard";

type CatalogKind = "programs" | "courses";

const PER_PAGE = 24;
const PRIORITY_CARDS = 3;
const countFormat = new Intl.NumberFormat("en-NG");

const COPY = {
  programs: {
    eyebrow: "Structured pathways",
    title: "Explore our programmes",
    description:
      "Find a structured learning path for your accounting and professional goals.",
    searchLabel: "Search programmes",
    noun: "programmes",
    singular: "programme",
  },
  courses: {
    eyebrow: "Learn with Accountant Pathfinder",
    title: "Find the course that moves you forward.",
    description:
      "Explore practical accounting and professional learning. Compare course content, access options and fees before you choose.",
    searchLabel: "Search by course name or keyword",
    noun: "courses",
    singular: "course",
  },
} as const;

export function CatalogBrowser({
  kind,
  basePath,
}: {
  kind: CatalogKind;
  basePath?: string;
}) {
  const isPrograms = kind === "programs";
  const copy = COPY[kind];

  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  // Search and filters are URL-backed so links can be shared and browser
  // navigation restores the catalogue state.
  const querySearch = params.get("q") ?? "";
  const rawLevel = params.get("level") ?? "all";
  const level = isLevelValue(rawLevel) ? rawLevel : "all";
  const programmeSlug = params.get("programme") ?? "all";

  const [searchDraft, setSearchDraft] = useState({
    source: querySearch,
    value: querySearch,
  });
  const searchInput =
    searchDraft.source === querySearch ? searchDraft.value : querySearch;
  const search = useDebouncedValue(searchInput.trim(), 300);

  const updateParams = useCallback(
    (
      patch: Record<string, string | null>,
      mode: "push" | "replace" = "push",
    ) => {
      const next = new URLSearchParams(params.toString());

      for (const [key, value] of Object.entries(patch)) {
        if (!value || value === "all") next.delete(key);
        else next.set(key, value);
      }

      const query = next.toString();
      const href = query ? pathname + "?" + query : pathname;

      if (mode === "replace") router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [params, pathname, router],
  );

  // Typing updates the URL only after the user pauses; discrete filters use
  // pushState semantics so Back/Forward restores the previous selection.
  useEffect(() => {
    if (search !== searchInput.trim()) return;
    if (search === querySearch.trim()) return;

    updateParams({ q: search || null }, "replace");
  }, [search, searchInput, querySearch, updateParams]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey)
        return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      event.preventDefault();
      searchRef.current?.focus();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const programsQuery = useQuery({
    queryKey: ["catalog", "programs", isPrograms ? search : ""],
    queryFn: () =>
      programApi.list({
        search: isPrograms ? search : undefined,
        perPage: PER_PAGE,
      }),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  const programs = programsQuery.data?.data ?? [];

  const selectedProgramme =
    programmeSlug === "all"
      ? undefined
      : programs.find((program) => program.slug === programmeSlug);
  const waitingForProgramme =
    !isPrograms && programmeSlug !== "all" && programsQuery.isPending;
  const invalidProgramme =
    !isPrograms &&
    programmeSlug !== "all" &&
    !programsQuery.isPending &&
    !programsQuery.isError &&
    !selectedProgramme;
  const programmeLookupError =
    !isPrograms &&
    programmeSlug !== "all" &&
    programsQuery.isError &&
    !programsQuery.data;

  const levelFilter = level === "all" ? undefined : level;

  const coursesQuery = useInfiniteQuery({
    queryKey: [
      "catalog",
      "courses",
      {
        search,
        level: levelFilter ?? null,
        programId: selectedProgramme?.id ?? null,
      },
    ],
    queryFn: ({ pageParam }) =>
      courseApi.list({
        page: pageParam,
        perPage: PER_PAGE,
        search,
        status: "PUBLISHED",
        level: levelFilter,
        programId: selectedProgramme?.id,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) =>
      lastPage.meta?.hasMore ? pages.length + 1 : undefined,
    enabled: !isPrograms && !waitingForProgramme && !invalidProgramme && !programmeLookupError,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const courses = useMemo(() => {
    const pages = coursesQuery.data?.pages ?? [];
    const unique = new Map<string, (typeof pages)[number]["data"][number]>();

    pages.forEach((page) => {
      page.data.forEach((course) => unique.set(course.id, course));
    });

    return [...unique.values()];
  }, [coursesQuery.data]);

  const totalCourses = Math.max(
    coursesQuery.data?.pages[0]?.meta?.total ?? 0,
    courses.length,
  );

  const activeQuery = isPrograms ? programsQuery : coursesQuery;
  const isPending = isPrograms
    ? programsQuery.isPending
    : waitingForProgramme ||
      (!invalidProgramme && !programmeLookupError && coursesQuery.isPending);
  const isError = isPrograms
    ? programsQuery.isError && !programsQuery.data
    : programmeLookupError || (coursesQuery.isError && !coursesQuery.data);
  const isRefreshing = activeQuery.isPlaceholderData;
  const hasActiveFilters = level !== "all" || programmeSlug !== "all";
  const hasQuery = Boolean(searchInput.trim()) || hasActiveFilters;
  const hasResults = isPrograms
    ? programs.length > 0
    : !invalidProgramme && courses.length > 0;

  const loadedCount = isPrograms ? programs.length : courses.length;
  const totalCount = isPrograms ? programs.length : totalCourses;
  const noun =
    loadedCount === 1 && totalCount === 1 ? copy.singular : copy.noun;
  const summary = isPending
    ? "Loading " + copy.noun + "…"
    : isRefreshing
      ? "Updating…"
      : !hasResults
        ? "No " + copy.noun + " found"
        : totalCount > loadedCount
          ? countFormat.format(loadedCount) +
            " of " +
            countFormat.format(totalCount) +
            " " +
            copy.noun
          : countFormat.format(totalCount) + " " + noun;

  const clearAll = () => {
    setSearchDraft({ source: querySearch, value: "" });
    updateParams({ q: null, level: null, programme: null });
    searchRef.current?.focus();
  };

  const retry = () => {
    if (programmeLookupError) void programsQuery.refetch();
    else void activeQuery.refetch();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 sm:space-y-10">
      <header className="rounded-lg border border-border bg-muted/30 px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <BookOpen className="size-3.5" aria-hidden="true" />
            {copy.eyebrow}
          </p>

          <h1 className="mt-5 max-w-2xl text-balance font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {copy.title}
          </h1>

          <p className="mt-4 max-w-xl text-pretty text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            {copy.description}
          </p>

          <div className="mt-7 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <label htmlFor="catalog-search" className="sr-only">
                {copy.searchLabel}
              </label>
              <Input
                ref={searchRef}
                id="catalog-search"
                type="search"
                inputMode="search"
                value={searchInput}
                onChange={(event) =>
                  setSearchDraft({
                    source: querySearch,
                    value: event.target.value,
                  })
                }
                placeholder={copy.searchLabel}
                autoComplete="off"
                aria-keyshortcuts="/"
                className="h-12 rounded-md border-border bg-background pl-10 pr-10 text-base shadow-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:appearance-none"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft({ source: querySearch, value: "" });
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 hidden h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded-xs border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground md:inline-flex"
                >
                  /
                </kbd>
              )}
            </div>

            {isPrograms ? null : (
              <a
                href="#catalog-results"
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Browse courses
              </a>
            )}
          </div>
        </div>
      </header>

      {!isPrograms ? (
        <section
          aria-label="Course filters"
          className="space-y-4 border-b border-border pb-5"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <SlidersHorizontal
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            Refine courses
          </div>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem] md:items-end">
            <div className="min-w-0">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Level
              </p>
              <div
                role="group"
                aria-label="Filter by level"
                className="flex flex-wrap gap-2"
              >
                {[{ value: "all", label: "All levels" }, ...LEVEL_OPTIONS].map(
                  (option) => (
                    <Button
                      key={option.value}
                      type="button"
                      size="sm"
                      variant={level === option.value ? "default" : "outline"}
                      aria-pressed={level === option.value}
                      onClick={() =>
                        updateParams({ level: option.value })
                      }
                      className="min-h-9 rounded-full px-3.5"
                    >
                      {option.label}
                    </Button>
                  ),
                )}
              </div>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="catalog-programme"
                className="mb-2 block text-xs font-medium text-muted-foreground"
              >
                Programme
              </label>
              <select
                id="catalog-programme"
                value={selectedProgramme?.slug ?? "all"}
                onChange={(event) =>
                  updateParams({ programme: event.target.value })
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All programmes</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.slug}>
                    {program.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters || searchInput ? (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearAll}
                className="h-9"
              >
                <X className="mr-1.5 size-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section
        id="catalog-results"
        aria-labelledby="catalog-results-heading"
        className="space-y-5 scroll-mt-24"
      >
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {isPrograms ? "Programmes" : "Course catalogue"}
            </p>
            <h2
              id="catalog-results-heading"
              className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
            >
              {isPrograms ? "Explore all programmes" : "Explore all courses"}
            </h2>
          </div>
          <p
            className="text-sm tabular-nums text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            {summary}
          </p>
        </div>

        <div
          aria-busy={isPending || isRefreshing}
          className={cn(
            "space-y-5 transition-opacity duration-200",
            isRefreshing ? "opacity-60" : "opacity-100",
          )}
        >
          {isPending ? (
            <CatalogSkeleton />
          ) : isError ? (
            <CatalogState
              title={"We couldn’t load the " + copy.noun}
              description="The catalogue service didn’t respond. Check your connection and try again."
              action={
                <Button
                  type="button"
                  className="h-10 px-4"
                  onClick={retry}
                >
                  <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                  Try again
                </Button>
              }
            />
          ) : hasResults ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {isPrograms
                  ? programs.map((program) => (
                      <ProgramCard key={program.id} program={program} />
                    ))
                  : courses.map((course, index) => (
                      <CourseCard
                        key={course.id}
                        course={course}
                        href={
                          basePath
                            ? basePath + "/" + course.slug
                            : "/courses/" + course.slug
                        }
                        priority={index < PRIORITY_CARDS}
                      />
                    ))}
              </div>

              {!isPrograms && coursesQuery.hasNextPage ? (
                <div className="flex flex-col items-center gap-3 border-t border-border pt-6">
                  <p className="text-xs tabular-nums text-muted-foreground">
                    Showing {countFormat.format(courses.length)} of{" "}
                    {countFormat.format(totalCourses)} courses
                  </p>
                  {coursesQuery.isFetchNextPageError ? (
                    <p className="text-sm text-destructive" role="alert">
                      We couldn’t load more courses. Try again.
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 min-w-40"
                    onClick={() => void coursesQuery.fetchNextPage()}
                    disabled={coursesQuery.isFetchingNextPage}
                  >
                    {coursesQuery.isFetchingNextPage ? (
                      <>
                        <Loader2
                          className="mr-2 size-4 motion-safe:animate-spin"
                          aria-hidden="true"
                        />
                        Loading more…
                      </>
                    ) : coursesQuery.isFetchNextPageError ? (
                      "Try again"
                    ) : (
                      "Load more courses"
                    )}
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <CatalogState
              title={
                hasQuery
                  ? "No matching " + copy.noun
                  : "Nothing published yet"
              }
              description={
                hasQuery
                  ? "Try a different search term, or remove a filter to see all available options."
                  : "No " +
                    copy.noun +
                    " are published right now. Check back soon."
              }
              action={
                hasQuery ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 px-4"
                    onClick={clearAll}
                  >
                    Clear search and filters
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
      </section>
    </div>
  );
}
