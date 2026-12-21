"use client";

// src/components/catalog/CatalogBrowser.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import {
  BookOpen,
  ChevronDown,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
/** Cards in the first row load eagerly; they are the likely LCP element. */
const PRIORITY_CARDS = 3;

const COPY = {
  programs: {
    eyebrow: "Structured Pathways",
    title: "Programmes",
    description:
      "Comprehensive certification tracks in accounting, audit, and professional practice.",
    searchLabel: "Search programmes…",
    noun: "programmes",
    singular: "programme",
  },
  courses: {
    eyebrow: "Focused Modules",
    title: "Courses",
    description:
      "Compare fees and access periods, then choose the course that fits your schedule.",
    searchLabel: "Search courses by title or topic…",
    noun: "courses",
    singular: "course",
  },
} as const;

const countFormat = new Intl.NumberFormat("en-NG");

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

  // Filters live in the URL: shareable, bookmarkable, back-button friendly.
  const rawLevel = params.get("level") ?? "all";
  const level = isLevelValue(rawLevel) ? rawLevel : "all";
  const programSlug = params.get("programme") ?? "all";
  const querySearch = params.get("q") ?? "";
  const [searchDraft, setSearchDraft] = useState({
    source: querySearch,
    value: querySearch,
  });
  const searchInput =
    searchDraft.source === querySearch ? searchDraft.value : querySearch;
  const search = useDebouncedValue(searchInput.trim(), 300);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (!value || value === "all") next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [params, pathname, router],
  );

  const lastSyncedSearch = useRef(querySearch.trim());
  useEffect(() => {
    if (search !== searchInput.trim()) return;

    const urlSearch = querySearch.trim();
    if (search === urlSearch) {
      lastSyncedSearch.current = search;
      return;
    }
    if (lastSyncedSearch.current === search) return;

    lastSyncedSearch.current = search;
    updateParams({ q: search });
  }, [search, searchInput, querySearch, updateParams]);

  // "/" shortcut jumps to search unless typing in a field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey)
        return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      )
        return;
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
    programSlug === "all"
      ? undefined
      : programs.find((p) => p.slug === programSlug);
  const waitingForProgramme =
    !isPrograms && programSlug !== "all" && programsQuery.isPending;
  const programId = selectedProgramme?.id;
  const levelFilter = level === "all" ? undefined : level;

  const coursesQuery = useInfiniteQuery({
    queryKey: [
      "catalog",
      "courses",
      { search, level: levelFilter ?? null, programId: programId ?? null },
    ],
    queryFn: ({ pageParam }) =>
      courseApi.list({
        page: pageParam,
        perPage: PER_PAGE,
        search,
        status: "PUBLISHED",
        level: levelFilter,
        programId,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.meta?.hasMore ? allPages.length + 1 : undefined,
    enabled: !isPrograms && !waitingForProgramme,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const courses = useMemo(() => {
    const pages = coursesQuery.data?.pages ?? [];
    const unique = new Map<string, (typeof pages)[number]["data"][number]>();
    pages.forEach((page) =>
      page.data.forEach((course) => unique.set(course.id, course)),
    );
    return [...unique.values()];
  }, [coursesQuery.data]);
  const totalCourses = Math.max(
    coursesQuery.data?.pages[0]?.meta?.total ?? 0,
    courses.length,
  );

  const activeQuery = isPrograms ? programsQuery : coursesQuery;
  const isPending = isPrograms
    ? programsQuery.isPending
    : coursesQuery.isPending || waitingForProgramme;
  const isError = activeQuery.isError && !activeQuery.data;
  const isRefreshing = activeQuery.isPlaceholderData;
  const hasActiveFilters = level !== "all" || programSlug !== "all";
  const hasResults = isPrograms ? programs.length > 0 : courses.length > 0;
  const hasQuery = Boolean(search) || hasActiveFilters;

  const loadedCount = isPrograms ? programs.length : courses.length;
  const totalCount = isPrograms ? programs.length : totalCourses;
  const noun =
    loadedCount === 1 && totalCount === 1 ? copy.singular : copy.noun;
  const summary = isPending
    ? `Loading ${copy.noun}…`
    : isRefreshing
      ? "Updating…"
      : !hasResults
        ? `No ${copy.noun} found`
        : totalCount > loadedCount
          ? `${countFormat.format(loadedCount)} of ${countFormat.format(totalCount)} ${copy.noun}`
          : `${countFormat.format(totalCount)} ${noun}`;

  const clearAll = () => {
    setSearchDraft({ source: querySearch, value: "" });
    updateParams({ q: null, level: null, programme: null });
    searchRef.current?.focus();
  };

  return (
    <div className="">
      {/* 1. Editorial Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-(--pf-accent)">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-headline text-balance text-foreground">
            {copy.title}
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-pretty text-muted-foreground">
            {copy.description}
          </p>
        </div>

        {/* Live Result Telemetry Pill */}
        <div className="shrink-0">
          <span
            role="status"
            className="inline-flex items-center gap-2 rounded-md border border-border/80 bg-card px-3 py-1.5 font-mono text-xs tabular-nums text-muted-foreground"
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                isPending || isRefreshing
                  ? "bg-brand-amber animate-pulse"
                  : "bg-(--pf-accent)",
              )}
            />
            {summary}
          </span>
        </div>
      </header>

      {/* 2. Unified 2026 Command & Filter Dock */}
      <div className="rounded-xl border border-border/80 bg-card/60 p-3 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          {/* Search Input with '/' Shortcut */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <label htmlFor="catalog-search" className="sr-only">
              {copy.searchLabel}
            </label>
            <Input
              ref={searchRef}
              id="catalog-search"
              type="search"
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
              className="h-10 rounded-lg border-border/80 bg-background pl-10 pr-10 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft({ source: querySearch, value: "" });
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 hidden h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded-xs border border-border bg-muted/70 px-1.5 font-mono text-[10px] font-medium text-muted-foreground md:inline-flex"
              >
                /
              </kbd>
            )}
          </div>

          {/* Custom-Styled Programme Selector */}
          {!isPrograms ? (
            <div className="relative md:w-64">
              <label htmlFor="catalog-programme" className="sr-only">
                Filter by programme
              </label>
              <select
                id="catalog-programme"
                value={selectedProgramme ? selectedProgramme.slug : "all"}
                onChange={(event) =>
                  updateParams({ programme: event.target.value })
                }
                className="h-10 w-full appearance-none rounded-lg border border-border/80 bg-background pl-3.5 pr-9 text-sm font-medium text-foreground outline-none transition-colors hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All programmes</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.slug}>
                    {program.title}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          ) : null}
        </div>

        {/* Bottom Filter Strip (Level Segmented Pills + Reset) */}
        {!isPrograms || hasActiveFilters || searchInput ? (
          <div className="mt-3 flex flex-col gap-3 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
            {!isPrograms ? (
              <header className="relative overflow-hidden rounded-lg border border-border bg-muted/30 px-5 py-4 sm:px-6 sm:py-8 lg:px-10 lg:py-8">
                <div className="relative max-w-3xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
                    <BookOpen className="size-3.5" aria-hidden="true" />
                    Learn with Accountant Pathfinder
                  </div>

                  <h1 className="mt-5 max-w-2xl text-balance font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                    Find the course that moves you forward.
                  </h1>

                  <p className="mt-4 max-w-xl text-pretty text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
                    Explore practical accounting and professional learning.
                    Compare course content, access options and fees before you
                    choose.
                  </p>

                  <div className="mt-7 flex max-w-2xl flex-col gap-3 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />

                      <label htmlFor="catalog-search" className="sr-only">
                        Search courses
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
                        placeholder="Search by course name or keyword"
                        autoComplete="off"
                        aria-keyshortcuts="/"
                        className="h-12 rounded-md border-border bg-background pl-10 pr-10 text-base shadow-none"
                      />

                      {searchInput ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchDraft({ source: querySearch, value: "" });
                            searchRef.current?.focus();
                          }}
                          aria-label="Clear search"
                          className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>

                    <a
                      href="#catalog-results"
                      className="inline-flex h-12 shrink-0 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Browse courses
                    </a>
                  </div>
                </div>
              </header>
            ) : (
              <span aria-hidden="true" />
            )}

            {hasActiveFilters || searchInput ? (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:self-auto"
              >
                <X className="size-3.5" aria-hidden />
                Reset filters
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* 3. Results Grid */}
      <div
        aria-busy={isPending || isRefreshing}
        className={cn(
          "transition-opacity duration-200",
          isRefreshing ? "opacity-60" : "opacity-100",
        )}
      >
        {isPending ? (
          <CatalogSkeleton />
        ) : isError ? (
          <CatalogState
            title="We couldn’t load the catalogue"
            description="The catalogue service didn’t respond. Check your connection and try again."
            action={
              <Button
                type="button"
                className="h-10 px-4"
                onClick={() => void activeQuery.refetch()}
              >
                <RefreshCw className="size-4" aria-hidden /> Try again
              </Button>
            }
          />
        ) : hasResults ? (
          <>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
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
                          ? `${basePath}/${course.slug}`
                          : `/courses/${course.slug}`
                      }
                      priority={index < PRIORITY_CARDS}
                    />
                  ))}
            </div>

            {!isPrograms && coursesQuery.hasNextPage ? (
              <div className="mt-10 flex flex-col items-center gap-3.5 border-t border-border/80 pt-8">
                <div
                  aria-hidden="true"
                  className="h-1 w-44 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-(--pf-accent) transition-[width] duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((courses.length / Math.max(totalCourses, 1)) * 100))}%`,
                    }}
                  />
                </div>
                <p className="font-mono text-xs tabular-nums text-muted-foreground">
                  Showing {countFormat.format(courses.length)} of{" "}
                  {countFormat.format(totalCourses)} courses
                </p>
                {coursesQuery.isFetchNextPageError ? (
                  <p className="text-sm text-destructive" role="alert">
                    We couldn’t load more courses.
                  </p>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 px-5"
                  onClick={() => void coursesQuery.fetchNextPage()}
                  disabled={coursesQuery.isFetchingNextPage}
                >
                  {coursesQuery.isFetchingNextPage ? (
                    <>
                      <Loader2
                        className="size-4 motion-safe:animate-spin"
                        aria-hidden
                      />{" "}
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
              hasQuery ? `No matching ${copy.noun}` : "Nothing published yet"
            }
            description={
              hasQuery
                ? "Try a different search term, or remove a filter to see all available options."
                : `No ${copy.noun} are published right now. Check back soon.`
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
    </div>
  );
}
