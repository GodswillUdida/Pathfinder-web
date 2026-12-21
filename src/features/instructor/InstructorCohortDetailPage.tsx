"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CalendarClock, CircleAlert, GraduationCap, MapPin, RefreshCw, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorCohort, fetchInstructorCohortStudents } from "./api";

export function InstructorCohortDetailPage({ cohortId }: { cohortId: string }) {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const cohort = useQuery({ queryKey: ["instructor-cohort", cohortId], queryFn: () => fetchInstructorCohort(cohortId) });
  const learners = useQuery({ queryKey: ["instructor-cohort-members", cohortId], queryFn: () => fetchInstructorCohortStudents(cohortId, { page: 1, limit: 50, status: "ACTIVE" }), enabled: !!cohort.data });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal><Link href="/instructor/cohorts" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" aria-hidden /> Back to cohorts</Link><div className="mt-4"><PageHeader eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"} title={cohort.data?.name ?? "Cohort details"} description={cohort.data?.description ?? "Cohort courses, instructors and learner memberships."} /></div></Reveal>
      {cohort.isPending ? <Panel><div className="h-28 animate-pulse rounded-xl bg-secondary" /></Panel> : cohort.isError ? <Panel><p role="alert" className="text-sm text-destructive">{cohort.error instanceof Error ? cohort.error.message : "Could not load cohort."}</p><button type="button" onClick={() => void cohort.refetch()} className="mt-3 text-sm font-semibold text-primary hover:underline">Retry</button></Panel> : cohort.data ? (
        <>
          <Reveal i={1} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Status</p><p className="mt-2 text-sm font-semibold text-foreground">{cohort.data.status.toLowerCase()}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Learners</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{cohort.data._count.members}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Courses</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{cohort.data._count.courses}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Centre</p><p className="mt-2 truncate text-sm font-semibold text-foreground">{cohort.data.centre || "Not specified"}</p></div>
          </Reveal>
          <Reveal i={2}>
            <Panel title="Cohort details">
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div><p className="text-xs text-muted-foreground">Start date</p><p className="mt-1 font-medium text-foreground">{cohort.data.startsAt ? new Date(cohort.data.startsAt).toLocaleDateString("en-NG", { dateStyle: "long" }) : "Not scheduled"}</p></div>
                <div><p className="text-xs text-muted-foreground">End date</p><p className="mt-1 font-medium text-foreground">{cohort.data.endsAt ? new Date(cohort.data.endsAt).toLocaleDateString("en-NG", { dateStyle: "long" }) : "Not scheduled"}</p></div>
                <div><p className="text-xs text-muted-foreground">Completion policy</p><p className="mt-1 font-medium text-foreground">{cohort.data.completionPolicy.toLowerCase().replaceAll("_", " ")}</p></div>
                <div><p className="text-xs text-muted-foreground">Location</p><p className="mt-1 inline-flex items-center gap-1 font-medium text-foreground"><MapPin className="size-3.5" aria-hidden />{cohort.data.centre || "Not specified"}</p></div>
              </div>
            </Panel>
          </Reveal>
          <Reveal i={3}>
            <Panel title="Courses in this cohort">
              {cohort.data.courses.length ? <div className="divide-y divide-border">{cohort.data.courses.map(({ course: item }) => <div key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><span className="grid size-9 place-items-center rounded-lg bg-secondary text-secondary-foreground"><BookOpen className="size-4" aria-hidden /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-foreground">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">{item.code || "No course code"} · {item.status.toLowerCase()}</p></div><Link href={`/instructor/courses/${item.id}`} className="text-xs font-semibold text-primary hover:underline">View course</Link></div>)}</div> : <p className="py-5 text-sm text-muted-foreground">No courses are linked to this cohort.</p>}
            </Panel>
          </Reveal>
          <Reveal i={4}>
            <Panel title="Assigned instructors">
              {cohort.data.instructors?.length ? <div className="flex flex-wrap gap-3">{cohort.data.instructors.map(({ user: instructor }) => <div key={instructor.id} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2"><span className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">{(instructor.name || "I").slice(0,1).toUpperCase()}</span><span className="text-sm font-medium text-foreground">{instructor.name || "Instructor"}</span></div>)}</div> : <p className="text-sm text-muted-foreground">No instructor assignments are visible.</p>}
            </Panel>
          </Reveal>
          <Reveal i={5}>
            <Panel title="Active learner memberships" action={<span className="text-xs text-muted-foreground">{learners.data?.meta?.total ?? "—"} active</span>}>
              {learners.isPending ? <div className="h-24 animate-pulse rounded-xl bg-secondary" /> : learners.isError ? <div className="flex items-center gap-2"><CircleAlert className="size-4 text-destructive" aria-hidden /><p role="alert" className="text-sm text-destructive">{learners.error instanceof Error ? learners.error.message : "Could not load cohort members."}</p></div> : learners.data?.data.length ? <div className="overflow-x-auto"><table className="w-full min-w-[32rem] text-left text-sm"><thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground"><th className="pb-3 pr-3 font-medium">Learner</th><th className="pb-3 pr-3 font-medium">Student ID</th><th className="pb-3 font-medium">Joined</th></tr></thead><tbody className="divide-y divide-border">{learners.data.data.map((row) => <tr key={row.id}><td className="py-3 pr-3"><Link href={`/instructor/learners/${row.student.user.id}`} className="font-medium text-foreground hover:text-primary">{row.student.user.name || "Unnamed learner"}</Link><span className="block text-xs text-muted-foreground">{row.student.user.email}</span></td><td className="py-3 pr-3 text-xs text-muted-foreground">{row.student.studentCode || "—"}</td><td className="py-3 text-xs text-muted-foreground">{new Date(row.joinedAt).toLocaleDateString("en-NG")}</td></tr>)}</tbody></table></div> : <div className="grid place-items-center py-7 text-center"><GraduationCap className="size-5 text-muted-foreground" aria-hidden /><p className="mt-2 text-sm font-semibold text-foreground">No active learners</p></div>}
            </Panel>
          </Reveal>
        </>
      ) : null}
    </div>
  );
}
