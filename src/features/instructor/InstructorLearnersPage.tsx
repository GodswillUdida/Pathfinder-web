"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Search,
  Users,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  getInstructorCohorts,
  getInstructorCourseStudents,
  getInstructorCourses,
  getInstructorCohortStudents,
  type InstructorCohortStudent,
  type InstructorCourseLearner,
} from "@/features/instructor/api";

type RosterScope = "course" | "cohort";
const PAGE_SIZE = 20;

interface LearnerRow {
  id: string;
  name: string;
  email: string;
  studentCode: string | null;
  status: string;
  joinedAt: string;
  href: string;
  progress?: number;
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

function courseRow(row: InstructorCourseLearner): LearnerRow {
  return {
    id: row.id,
    name: row.user.name,
    email: row.user.email,
    studentCode: row.user.studentProfile?.studentCode ?? null,
    status: row.status,
    joinedAt: row.startedAt,
    href: `/instructor/learners/${row.user.id}`,
    progress: row.progressPercentage,
  };
}

function cohortRow(row: InstructorCohortStudent): LearnerRow {
  return {
    id: row.id,
    name: row.student.user.name,
    email: row.student.user.email,
    studentCode: row.student.studentCode,
    status: row.status,
    joinedAt: row.joinedAt,
    href: `/instructor/learners/${row.student.user.id}`,
  };
}

export function InstructorLearnersPage() {
  const [scope, setScope] = useState<RosterScope>("course");
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const coursesQuery = useQuery({
    queryKey: ["instructor", "courses", "learner-filter"],
    queryFn: () => getInstructorCourses({ page: 1, limit: 100 }),
    staleTime: 60_000,
  });
  const cohortsQuery = useQuery({
    queryKey: ["instructor", "cohorts", "learner-filter"],
    queryFn: () => getInstructorCohorts({ page: 1, limit: 100 }),
    staleTime: 60_000,
  });

  const options = scope === "course"
    ? (coursesQuery.data?.courses ?? []).map((item) => ({ id: item.id, label: item.title }))
    : (cohortsQuery.data?.cohorts ?? []).map((item) => ({ id: item.id, label: item.name }));
  const activeId = selectedId && options.some((option) => option.id === selectedId)
    ? selectedId
    : options[0]?.id ?? "";

  const courseRosterQuery = useQuery({
    queryKey: ["instructor", "learners", "course", activeId, { page, search }],
    queryFn: () => getInstructorCourseStudents({ courseId: activeId, page, limit: PAGE_SIZE, search }),
    enabled: scope === "course" && Boolean(activeId),
    staleTime: 30_000,
  });

  const cohortRosterQuery = useQuery({
    queryKey: ["instructor", "learners", "cohort", activeId, { page, search }],
    queryFn: () => getInstructorCohortStudents({ cohortId: activeId, page, limit: PAGE_SIZE, search }),
    enabled: scope === "cohort" && Boolean(activeId),
    staleTime: 30_000,
  });

  const optionsPending = scope === "course" ? coursesQuery.isPending : cohortsQuery.isPending;
  const rosterPending = scope === "course" ? courseRosterQuery.isPending : cohortRosterQuery.isPending;
  const rosterError = scope === "course" ? courseRosterQuery.isError : cohortRosterQuery.isError;
  const refetchRoster = () => scope === "course"
    ? courseRosterQuery.refetch()
    : cohortRosterQuery.refetch();
  const meta = scope === "course" ? courseRosterQuery.data?.meta : cohortRosterQuery.data?.meta;
  const rows: LearnerRow[] = scope === "course"
    ? (courseRosterQuery.data?.students ?? []).map(courseRow)
    : (cohortRosterQuery.data?.students ?? []).map(cohortRow);

  function changeScope(next: RosterScope) {
    setScope(next);
    setSelectedId("");
    setSearch("");
    setPage(1);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Teaching"
          title="Learners"
          description="Find learners across your assigned courses and cohorts, then review their learning records."
          actions={
            <Link href="/instructor" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft className="size-4" aria-hidden /> Overview
            </Link>
          }
        />
      </Reveal>

      <Panel>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Choose a roster</p>
            <p className="mt-1 text-xs text-muted-foreground">Only your assigned teaching groups are available.</p>
            <div className="mt-3 inline-flex rounded-lg border border-border bg-muted/40 p-1">
              <button type="button" aria-pressed={scope === "course"} onClick={() => changeScope("course")} className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${scope === "course" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                Course learners
              </button>
              <button type="button" aria-pressed={scope === "cohort"} onClick={() => changeScope("cohort")} className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${scope === "cohort" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                Cohort members
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[min(100%,34rem)]">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{scope === "course" ? "Assigned course" : "Assigned cohort"}</span>
              <select
                value={activeId}
                onChange={(event) => { setSelectedId(event.target.value); setPage(1); }}
                disabled={optionsPending || options.length === 0}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {options.length ? options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>) : <option value="">{optionsPending ? "Loading assignments…" : "No assignments available"}</option>}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Search learners</span>
              <span className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => changeSearch(event.target.value)}
                  placeholder="Name or email..."
                  aria-label="Search learners by name or email"
                  className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </span>
            </label>
          </div>
        </div>
      </Panel>

      <Panel title="Learner directory" action={<span className="text-xs text-muted-foreground">{meta ? `${meta.total} learners` : "Assignment roster"}</span>}>
        {optionsPending || rosterPending ? (
          <div className="space-y-3 py-3" role="status">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-14 animate-pulse rounded-lg bg-secondary" />)}
          </div>
        ) : !activeId ? (
          <div className="grid justify-items-center py-10 text-center">
            <Users className="size-6 text-muted-foreground" aria-hidden />
            <p className="mt-3 text-sm font-medium text-foreground">No assigned {scope === "course" ? "courses" : "cohorts"}</p>
            <p className="mt-1 text-sm text-muted-foreground">Ask an administrator to assign a {scope} to your instructor account.</p>
          </div>
        ) : rosterError ? (
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-muted-foreground">We couldn’t load this learner roster.</p>
            <button type="button" onClick={() => void refetchRoster()} className="mt-3 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">Try again</button>
          </div>
        ) : rows.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Learner</th>
                    <th className="pb-3 pr-4 font-medium">Student ID</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    {scope === "course" ? <th className="pb-3 pr-4 font-medium">Progress</th> : null}
                    <th className="pb-3 pr-4 font-medium">Since</th>
                    <th className="pb-3 font-medium"><span className="sr-only">View</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-foreground">{row.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{row.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">{row.studentCode || "—"}</td>
                      <td className="py-3 pr-4"><span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{row.status.toLowerCase().replaceAll("_", " ")}</span></td>
                      {scope === "course" ? (
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, row.progress ?? 0))}%` }} /></div>
                            <span className="text-xs tabular-nums text-muted-foreground">{Math.round(row.progress ?? 0)}%</span>
                          </div>
                        </td>
                      ) : null}
                      <td className="py-3 pr-4 text-xs text-muted-foreground">{dateLabel(row.joinedAt)}</td>
                      <td className="py-3 text-right">
                        <Link href={row.href} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          View profile <ArrowRight className="size-3.5" aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {meta && meta.pages > 1 ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">Page {meta.page} of {meta.pages}</p>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40"><ArrowLeft className="size-4" aria-hidden /> Previous</button>
                  <button type="button" disabled={!meta.hasMore} onClick={() => setPage((current) => current + 1)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">Next <ArrowRight className="size-4" aria-hidden /></button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="grid justify-items-center py-10 text-center">
            <GraduationCap className="size-6 text-muted-foreground" aria-hidden />
            <p className="mt-3 text-sm font-medium text-foreground">No learners found</p>
            <p className="mt-1 text-sm text-muted-foreground">{search ? "Try another name or email address." : "Learners in this assignment will appear here."}</p>
          </div>
        )}
      </Panel>
    </div>
  );
}
