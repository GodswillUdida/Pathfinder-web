"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CircleAlert, Clock3, Layers3, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorCourses } from "./api";

function duration(seconds: number) {
  if (!seconds) return "—";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export function InstructorCoursesPage() {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const courses = useQuery({
    queryKey: ["instructor-courses", search],
    queryFn: () => fetchInstructorCourses({ page: 1, limit: 50, search }),
    staleTime: 30_000,
  });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"}
          title="Courses"
          description={isAdmin
            ? "Browse every course in the Pathfinder catalogue and inspect its learning structure."
            : "Review the courses assigned to your teaching responsibilities."}
        />
      </Reveal>

      {isAdmin && (
        <Reveal i={1}>
          <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
            <p className="text-muted-foreground">You are viewing organisation-wide course data. Course creation and catalogue editing remain in the Admin workspace.</p>
          </div>
        </Reveal>
      )}

      <Reveal i={2}>
        <Panel title="Course catalogue" action={<span className="text-xs text-muted-foreground">{courses.data?.meta?.total ?? "—"} courses</span>}>
          <form onSubmit={submitSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by course title or code" aria-label="Search courses" className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
            <button type="submit" className="h-10 rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Search</button>
          </form>

          {courses.isPending ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[0,1,2,3].map((item) => <div key={item} className="h-36 animate-pulse rounded-xl bg-secondary" />)}
            </div>
          ) : courses.isError ? (
            <div className="flex flex-wrap items-center gap-3 py-6">
              <CircleAlert className="size-4 text-destructive" aria-hidden />
              <p role="alert" className="flex-1 text-sm text-destructive">{courses.error instanceof Error ? courses.error.message : "Could not load courses."}</p>
              <button type="button" onClick={() => void courses.refetch()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><RefreshCw className="size-3.5" aria-hidden /> Retry</button>
            </div>
          ) : courses.data?.data.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {courses.data.data.map((course) => (
                <Link key={course.id} href={`/instructor/courses/${course.id}`} className="group rounded-xl border border-border bg-card p-4 outline-none transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><BookOpen className="size-[18px]" aria-hidden /></span>
                    <span className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{course.status.toLowerCase()}</span>
                  </div>
                  <h2 className="mt-4 text-sm font-semibold text-foreground group-hover:text-primary">{course.title}</h2>
                  <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{course.description || "No course description available."}</p>
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    {course.code && <span className="font-medium text-foreground">{course.code}</span>}
                    <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden /> {duration(course.totalDurationSeconds)}</span>
                    {course.level && <span>{course.level}</span>}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid place-items-center py-10 text-center">
              <Layers3 className="size-5 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm font-semibold text-foreground">No courses found</p>
              <p className="mt-1 text-xs text-muted-foreground">{search ? "Try another search term." : "Courses assigned to your workspace will appear here."}</p>
            </div>
          )}
        </Panel>
      </Reveal>
    </div>
  );
}
