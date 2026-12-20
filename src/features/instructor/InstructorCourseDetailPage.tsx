"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CircleAlert, Clock3, GraduationCap, RefreshCw, Search, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorCourse, fetchInstructorCourseStudents } from "./api";

function formatDuration(seconds: number) {
  if (!seconds) return "—";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export function InstructorCourseDetailPage({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const course = useQuery({
    queryKey: ["instructor-course", courseId],
    queryFn: () => fetchInstructorCourse(courseId),
  });
  const learners = useQuery({
    queryKey: ["instructor-course-students", courseId, search],
    queryFn: () => fetchInstructorCourseStudents(courseId, { page: 1, limit: 50, search }),
    enabled: !!course.data,
  });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <Link href="/instructor/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" aria-hidden /> Back to courses</Link>
        <div className="mt-4">
          <PageHeader eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"} title={course.data?.title ?? "Course details"} description={course.data?.description ?? "Course structure and enrolled learners."} />
        </div>
      </Reveal>

      {course.isPending ? <Panel><div className="h-24 animate-pulse rounded-xl bg-secondary" /></Panel> : course.isError ? (
        <Panel><p role="alert" className="text-sm text-destructive">{course.error instanceof Error ? course.error.message : "Could not load this course."}</p><button type="button" onClick={() => void course.refetch()} className="mt-3 text-sm font-semibold text-primary hover:underline">Retry</button></Panel>
      ) : course.data ? (
        <>
          <Reveal i={1} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Course status</p><p className="mt-2 text-sm font-semibold text-foreground">{course.data.status.toLowerCase()}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Modules</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{course.data.modules.length}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Topics</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{course.data.modules.reduce((sum, module) => sum + module.topics.length, 0)}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Enrolled learners</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{course.data._count.enrollments}</p></div>
          </Reveal>

          <Reveal i={2}>
            <Panel title="Course curriculum" action={<span className="text-xs text-muted-foreground">{formatDuration(course.data.totalDurationSeconds)} total</span>}>
              {course.data.modules.length ? (
                <ol className="space-y-3">
                  {course.data.modules.map((module, index) => (
                    <li key={module.id} className="rounded-xl border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-secondary text-xs font-semibold text-secondary-foreground">{index + 1}</span><h2 className="truncate text-sm font-semibold text-foreground">{module.title}</h2></div>
                        <span className="text-xs text-muted-foreground">{module.topics.length} topics · {formatDuration(module.totalDurationSeconds)}</span>
                      </div>
                      {module.topics.length > 0 && (
                        <ul className="mt-3 divide-y divide-border border-t border-border pl-9">
                          {module.topics.map((topic, topicIndex) => (
                            <li key={topic.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                              <span className="min-w-0 truncate text-muted-foreground">{index + 1}.{topicIndex + 1} {topic.title}</span>
                              <span className="shrink-0 text-xs text-muted-foreground">{formatDuration(topic.durationSeconds)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ol>
              ) : <div className="grid place-items-center py-8 text-center"><BookOpen className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No curriculum published</p><p className="mt-1 text-xs text-muted-foreground">Modules and topics will appear when added to this course.</p></div>}
            </Panel>
          </Reveal>

          <Reveal i={3}>
            <Panel title="Enrolled learners" action={<span className="text-xs text-muted-foreground">{learners.data?.meta?.total ?? course.data._count.enrollments} total</span>}>
              <form onSubmit={submitSearch} className="mb-4 flex gap-2">
                <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden /><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search learner name or email" aria-label="Search learners" className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
                <button type="submit" className="h-10 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Search</button>
              </form>
              {learners.isPending ? <div className="h-28 animate-pulse rounded-xl bg-secondary" /> : learners.isError ? <p role="alert" className="text-sm text-destructive">{learners.error instanceof Error ? learners.error.message : "Could not load learners."}</p> : learners.data?.data.length ? (
                <div className="overflow-x-auto"><table className="w-full min-w-[38rem] text-left text-sm"><thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground"><th className="pb-3 pr-3 font-medium">Learner</th><th className="pb-3 pr-3 font-medium">Enrollment</th><th className="pb-3 pr-3 font-medium">Progress</th><th className="pb-3 font-medium">Started</th></tr></thead><tbody className="divide-y divide-border">{learners.data.data.map((row) => <tr key={row.id}><td className="py-3 pr-3"><Link href={`/instructor/learners/${row.user.id}`} className="font-medium text-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{row.user.name || "Unnamed learner"}</Link><span className="block text-xs text-muted-foreground">{row.user.email}</span></td><td className="py-3 pr-3 text-xs text-muted-foreground">{row.status.toLowerCase()}</td><td className="py-3 pr-3"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, row.progressPercentage))}%` }} /></div><span className="text-xs tabular-nums text-muted-foreground">{Math.round(row.progressPercentage)}%</span></div></td><td className="py-3 text-xs text-muted-foreground">{new Date(row.startedAt).toLocaleDateString("en-NG")}</td></tr>)}</tbody></table></div>
              ) : <div className="grid place-items-center py-8 text-center"><Users className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No enrolled learners found</p></div>}
            </Panel>
          </Reveal>
        </>
      ) : null}
    </div>
  );
}
