"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { courseApi } from "@/lib/courses";
import { LEVEL_OPTIONS, isLevelValue } from "@/lib/format";
import { programApi } from "@/features/catalog/api";
import { CatalogSkeleton, CatalogState } from "./CatalogState";
import { CourseCard } from "./CourseCard";
import { ProgramCard } from "./ProgramCard";

type CatalogKind = "programs" | "courses";

const PER_PAGE = 24;

const COPY = {
  programs: {
    title: "Programmes",
    description: "Structured learning pathways in accounting and professional practice.",
    searchLabel: "Search programmes",
    noun: "programmes",
  },
  courses: {
    title: "Courses",
    description: "Compare fees and access periods, then choose the course that fits.",
    searchLabel: "Search courses",
    noun: "courses",
  },
} as const;

export function CatalogBrowser({ kind, basePath }: { kind: CatalogKind; basePath?: string }) {
  const isPrograms = kind === "programs";
  const copy = COPY[kind];

  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filters live in the URL: shareable, bookmarkable, back-button friendly.
  // Search keeps a local copy so typing stays instant.
  const rawLevel = params.get("level") ?? "all";
  const level = isLevelValue(rawLevel) ? rawLevel : "all";
  const programSlug = params.get("programme") ?? "all";
  const querySearch = params.get("q") ?? "";
  const [searchDraft, setSearchDraft] = useState({ source: querySearch, value: querySearch });
  const searchInput = searchDraft.source === querySearch ? searchDraft.value : querySearch;
  const search = useDebouncedValue(searchInput.trim(), 300);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (!value || value === "all") next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const lastSyncedSearch = useRef(querySearch.trim());
  useEffect(() => {
    // Wait for the debounce to catch up after browser back/forward navigation.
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

  // Published programmes: the list on /programs, and the options for the
  // programme filter on the courses views (GET /courses filters by programId).
  const programsQuery = useQuery({
    queryKey: ["catalog", "programs", isPrograms ? search : ""],
    queryFn: () => programApi.list({ search: isPrograms ? search : undefined, perPage: PER_PAGE }),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  const programs = programsQuery.data?.data ?? [];

  const selectedProgramme = programSlug === "all" ? undefined : programs.find((p) => p.slug === programSlug);
  // A programme in the URL can't be turned into a programId until the list has loaded.
  const waitingForProgramme = !isPrograms && programSlug !== "all" && programsQuery.isPending;
  const programId = selectedProgramme?.id;
  const levelFilter = level === "all" ? undefined : level;

  const coursesQuery = useInfiniteQuery({
    queryKey: ["catalog", "courses", { search, level: levelFilter ?? null, programId: programId ?? null }],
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
    getNextPageParam: (lastPage, allPages) => (lastPage.meta?.hasMore ? allPages.length + 1 : undefined),
    enabled: !isPrograms && !waitingForProgramme,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const courses = useMemo(() => {
    const pages = coursesQuery.data?.pages ?? [];
    const unique = new Map<string, (typeof pages)[number]["data"][number]>();
    pages.forEach((page) => page.data.forEach((course) => unique.set(course.id, course)));
    return [...unique.values()];
  }, [coursesQuery.data]);
  const totalCourses = coursesQuery.data?.pages[0]?.meta?.total ?? courses.length;

  const activeQuery = isPrograms ? programsQuery : coursesQuery;
  const isPending = isPrograms ? programsQuery.isPending : coursesQuery.isPending || waitingForProgramme;
  const isError = activeQuery.isError && !activeQuery.data;
  const isRefreshing = activeQuery.isPlaceholderData;
  const hasActiveFilters = level !== "all" || programSlug !== "all";
  const hasResults = isPrograms ? programs.length > 0 : courses.length > 0;
  const hasQuery = Boolean(search) || hasActiveFilters;

  const clearAll = () => {
    setSearchDraft({ source: querySearch, value: "" });
    updateParams({ q: null, level: null, programme: null });
  };

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="text-headline">{copy.title}</h1>
        <p className="mt-3 text-base leading-7 text-muted-foreground">{copy.description}</p>
      </header>

      <div className="mt-8 border-y border-border py-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <label htmlFor="catalog-search" className="sr-only">
              {copy.searchLabel}
            </label>
            <Input
              id="catalog-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchDraft({ source: querySearch, value: event.target.value })}
              placeholder={copy.searchLabel}
              autoComplete="off"
              className="h-11 pl-10 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchDraft({ source: querySearch, value: "" })}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>

          {!isPrograms ? (
            <div className="md:w-64">
              <label htmlFor="catalog-programme" className="sr-only">
                Filter by programme
              </label>
              <select
                id="catalog-programme"
                value={selectedProgramme ? selectedProgramme.slug : "all"}
                onChange={(event) => updateParams({ programme: event.target.value })}
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base md:text-sm dark:bg-input/30"
              >
                <option value="all">All programmes</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.slug}>
                    {program.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        {!isPrograms ? (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Filter by level" className="flex flex-wrap gap-2">
              {[{ value: "all", label: "All levels" }, ...LEVEL_OPTIONS].map((option) => {
                const selected = level === option.value;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    variant={selected ? "default" : "outline"}
                    aria-pressed={selected}
                    onClick={() => updateParams({ level: option.value })}
                    className="h-9 rounded-full px-4 text-sm"
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <p role="status" className="text-sm text-muted-foreground">
                {isPending ? "Loading courses…" : `${totalCourses} ${totalCourses === 1 ? "course" : "courses"}`}
              </p>
              {hasActiveFilters || searchInput ? (
                <Button type="button" variant="ghost" onClick={clearAll} className="h-9">
                  <X className="size-3.5" aria-hidden />
                  Clear all
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div
        aria-busy={isPending || isRefreshing}
        className={isRefreshing ? "opacity-60 transition-opacity" : "transition-opacity"}
      >
        {isPending ? (
          <CatalogSkeleton />
        ) : isError ? (
          <CatalogState
            title="We couldn't load the catalogue"
            description="The catalogue service didn't respond. Check your connection and try again."
            action={
              <Button type="button" className="h-10 px-4" onClick={() => void activeQuery.refetch()}>
                <RefreshCw className="size-4" aria-hidden /> Try again
              </Button>
            }
          />
        ) : hasResults ? (
          <>
            <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              {isPrograms
                ? programs.map((program) => <ProgramCard key={program.id} program={program} />)
                : courses.map((course) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      href={basePath ? `${basePath}/${course.slug}` : `/courses/${course.slug}`}
                    />
                  ))}
            </div>

            {!isPrograms && coursesQuery.hasNextPage ? (
              <div className="flex flex-col items-center gap-3 py-10">
                {coursesQuery.isFetchNextPageError ? (
                  <p className="text-sm text-destructive" role="alert">
                    We couldn&apos;t load more courses.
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
                      <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden /> Loading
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
            title={hasQuery ? `No matching ${copy.noun}` : "Nothing published yet"}
            description={
              hasQuery
                ? "Try a different search term, or remove a filter."
                : `No ${copy.noun} are published right now. Check back soon.`
            }
            action={
              hasQuery ? (
                <Button type="button" variant="outline" className="h-10 px-4" onClick={clearAll}>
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