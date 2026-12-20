"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CircleAlert, GraduationCap, RefreshCw, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorStudent } from "./api";

export function InstructorLearnerDetailPage({ studentId }: { studentId: string }) {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const student = useQuery({
    queryKey: ["instructor-student", studentId],
    queryFn: () => fetchInstructorStudent(studentId),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <Link href="/instructor/learners" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" aria-hidden /> Back to learners</Link>
        <div className="mt-4"><PageHeader eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"} title={student.data?.name || "Learner profile"} description="Student profile, cohort memberships and course enrolments." /></div>
      </Reveal>

      {student.isPending ? <Panel><div className="h-28 animate-pulse rounded-xl bg-secondary" /></Panel> : student.isError ? (
        <Panel><p role="alert" className="text-sm text-destructive">{student.error instanceof Error ? student.error.message : "Could not load learner profile."}</p><button type="button" onClick={() => void student.refetch()} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><RefreshCw className="size-3.5" aria-hidden /> Retry</button></Panel>
      ) : student.data ? (
        <>
          <Reveal i={1}>
            <Panel title="Student profile">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {student.data.profileImage ? <img src={student.data.profileImage} alt="" className="size-16 rounded-full object-cover" /> : <span className="grid size-16 place-items-center rounded-full bg-secondary text-secondary-foreground"><GraduationCap className="size-7" aria-hidden /></span>}
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold text-foreground">{student.data.name || "Unnamed learner"}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{student.data.email}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{student.data.phone || "No phone number provided"} · Joined Pathfinder {new Date(student.data.createdAt).toLocaleDateString("en-NG")}</p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2 text-xs"><span className="block text-muted-foreground">Student ID</span><span className="mt-1 block font-semibold text-foreground">{student.data.studentProfile?.studentCode || "Not assigned"}</span></div>
              </div>
              {student.data.studentProfile && <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4 text-xs"><span className="rounded-full border border-border px-2.5 py-1 font-medium text-muted-foreground">Profile {student.data.studentProfile.status.toLowerCase()}</span><span className="rounded-full border border-border px-2.5 py-1 font-medium text-muted-foreground">Source {student.data.studentProfile.registrationSource.toLowerCase()}</span><span className="rounded-full border border-border px-2.5 py-1 font-medium text-muted-foreground">Registered {new Date(student.data.studentProfile.registeredAt).toLocaleDateString("en-NG")}</span></div>}
            </Panel>
          </Reveal>

          <Reveal i={2}>
            <Panel title="Cohort memberships" action={<span className="text-xs text-muted-foreground">{student.data.studentProfile?.cohortMemberships.length ?? 0} memberships</span>}>
              {student.data.studentProfile?.cohortMemberships.length ? <div className="divide-y divide-border">{student.data.studentProfile.cohortMemberships.map((membership) => <div key={membership.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div><p className="text-sm font-semibold text-foreground">{membership.cohort.name}</p><p className="mt-1 text-xs text-muted-foreground">Joined {new Date(membership.joinedAt).toLocaleDateString("en-NG")}{membership.expiresAt ? ` · Expires ${new Date(membership.expiresAt).toLocaleDateString("en-NG")}` : ""}</p></div><span className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{membership.status.toLowerCase()}</span></div>)}</div> : <p className="py-5 text-sm text-muted-foreground">No cohort memberships are visible in your access scope.</p>}
            </Panel>
          </Reveal>

          <Reveal i={3}>
            <Panel title="Course enrolments" action={<span className="text-xs text-muted-foreground">{student.data.enrollments.length} enrolments</span>}>
              {student.data.enrollments.length ? <div className="divide-y divide-border">{student.data.enrollments.map((enrollment) => <div key={enrollment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><BookOpen className="size-4" aria-hidden /></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-foreground">{enrollment.course.title}</p><p className="mt-1 text-xs text-muted-foreground">{enrollment.course.code || "Course"} · Started {new Date(enrollment.startedAt).toLocaleDateString("en-NG")}</p></div></div><div className="text-right"><p className="text-xs font-semibold text-foreground">{Math.round(enrollment.progressPercentage)}% complete</p><p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{enrollment.status.toLowerCase()}</p></div></div>)}</div> : <div className="grid place-items-center py-8 text-center"><Users className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No course enrolments</p></div>}
            </Panel>
          </Reveal>
        </>
      ) : null}
    </div>
  );
}
