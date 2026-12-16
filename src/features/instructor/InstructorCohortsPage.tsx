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
import { getInstructorCohorts } from "@/features/instructor/api";

const PAGE_SIZE = 12;

function formatDate(value: string | null) {
  if (!value) return "Dates to be confirmed";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Dates to be confirmed"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

export function InstructorCohortsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const cohortsQuery = useQuery({
    queryKey: ["instructor", "cohorts", { page, search }],
    queryFn: () => getInstructorCohorts({ page, limit: PAGE_SIZE, search }),
    staleTime: 60_000,
    retry: 1,
  });

  const cohorts = cohortsQuery.data?.cohorts ?? [];
  const meta = cohortsQuery.data?.meta;

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Teaching"
          title="My cohorts"
          description="Teaching groups assigned to you, including their courses, location and learner capacity."
          actions={
            <Link
              href="/instructor"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4" aria-hidden /> Overview
            </Link>
          }
        />
      </Reveal>

      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Assigned cohorts</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {meta ? `${meta.total} cohort${meta.total === 1 ? "" : "s"} assigned` : "Your teaching groups"}
            </p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Search cohorts or centres..."
              aria-label="Search assigned cohorts"
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>
      </Panel>

      {cohortsQuery.isPending ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading cohorts">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-44 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : cohortsQuery.isError ? (
        <Panel>
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-muted-foreground">We couldn’t load your assigned cohorts.</p>
            <button type="button" onClick={() => void cohortsQuery.refetch()} className="mt-3 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
              Try again
            </button>
          </div>
        </Panel>
      ) : cohorts.length === 0 ? (
        <Panel>
          <div className="grid justify-items-center py-12 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-secondary text-secondary-foreground">
              <Users className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 text-sm font-semibold text-foreground">{search ? "No matching cohorts" : "No cohorts assigned yet"}</h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
              {search ? "Try another cohort name or centre." : "Cohorts assigned to your instructor account will appear here."}
            </p>
            {search ? <button type="button" onClick={() => updateSearch("")} className="mt-4 text-sm font-semibold text-primary hover:underline">Clear search</button> : null}
          </div>
        </Panel>
      ) : (
        <>
          <Reveal i={1}>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {cohorts.map((cohort) => (
                <Link
                  key={cohort.id}
                  href={`/instructor/cohorts/${cohort.id}`}
                  className="group flex min-h-48 flex-col rounded-xl border border-border bg-card p-4 outline-none transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{cohort.slug}</span>
                    <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{cohort.status.toLowerCase()}</span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold leading-snug text-foreground group-hover:text-primary">{cohort.name}</h3>
                  {cohort.description ? <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">{cohort.description}</p> : null}
                  <div className="mt-auto space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2"><CalendarDays className="size-3.5" aria-hidden />{formatDate(cohort.startsAt)}{cohort.endsAt ? ` – ${formatDate(cohort.endsAt)}` : ""}</span>
                    {cohort.centre ? <span className="flex items-center gap-2"><MapPin className="size-3.5" aria-hidden />{cohort.centre}</span> : null}
                    <span className="flex items-center gap-2"><Users className="size-3.5" aria-hidden />{cohort._count.members} members · {cohort._count.courses} courses</span>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>

          {meta && meta.pages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Page {meta.page} of {meta.pages} · {meta.total} cohorts</p>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1 || cohortsQuery.isFetching} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
                  <ArrowLeft className="size-4" aria-hidden /> Previous
                </button>
                <button type="button" disabled={!meta.hasMore || cohortsQuery.isFetching} onClick={() => setPage((current) => current + 1)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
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
