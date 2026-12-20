"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Clock3,
  GraduationCap,
  Layers3,
  RefreshCw,
  ShieldCheck,
  Video,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal, Stat } from "@/features/dashboard/parts";
import { fetchInstructorDashboard, type InstructorDashboardSession } from "./api";

function formatSessionDate(value: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function SessionRow({ session }: { session: InstructorDashboardSession }) {
  const cohortNames = session.cohorts.map(({ cohort }) => cohort.name);
  const statusLabel = session.status === "LIVE" ? "Live now" : "Scheduled";

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
        <Video className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-foreground">{session.title}</h3>
          <span
            className={
              session.status === "LIVE"
                ? "rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success"
                : "rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground"
            }
          >
            {statusLabel}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {cohortNames.length ? cohortNames.join(" · ") : "No cohort assigned"}
          {" · "}
          {session.deliveryMode.toLowerCase().replace("_", " ")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground sm:text-right">
        <Clock3 className="size-3.5" aria-hidden />
        <time dateTime={session.startsAt}>{formatSessionDate(session.startsAt)}</time>
      </div>
    </li>
  );
}

export function InstructorOverview() {
  const { user } = useAuth();
  const role = normalizeRole(user?.role);
  const isAdmin = hasAdminPrivileges(role);
  const firstName =
    user?.name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "there";

  const dashboard = useQuery({
    queryKey: ["instructor-dashboard", role],
    queryFn: fetchInstructorDashboard,
    staleTime: 60_000,
    retry: 1,
  });

  const stats = dashboard.data?.statistics;
  const metrics = [
    {
      label: isAdmin ? "Courses across Pathfinder" : "Assigned courses",
      value: stats?.assignedCourses,
      icon: Layers3,
    },
    {
      label: isAdmin ? "All cohorts" : "Assigned cohorts",
      value: stats?.assignedCohorts,
      icon: CalendarClock,
    },
    {
      label: isAdmin ? "Active students" : "Active learners",
      value: stats?.activeStudents,
      icon: GraduationCap,
    },
    {
      label: "Upcoming sessions",
      value: stats?.upcomingSessions,
      icon: Video,
    },
    {
      label: "Completed sessions",
      value: stats?.completedSessions,
      icon: CheckCircle2,
    },
    {
      label: "Scheduled sessions",
      value: stats?.pendingSessions,
      icon: Clock3,
    },
  ] as const;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Instructor workspace"}
          title={<>Good to have you here, {firstName}.</>}
          description={
            isAdmin
              ? "Oversee teaching activity, live sessions and attendance across every cohort."
              : "Your teaching activity, upcoming sessions and learners across the cohorts assigned to you."
          }
          actions={
            isAdmin ? (
              <Link
                href="/admin"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground outline-none transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ShieldCheck className="size-4" aria-hidden />
                Administration
              </Link>
            ) : undefined
          }
        />
      </Reveal>

      <Reveal i={1}>
        <div
          className={
            isAdmin
              ? "flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 sm:flex-row sm:items-center"
              : "flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center"
          }
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              {isAdmin ? "Organisation-wide access" : "Assignment-based access"}
            </p>
            <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
              {isAdmin
                ? "You can manage teaching activities across all cohorts. Administrative permissions remain active in this workspace."
                : "You can manage courses, learners and teaching activities within your current cohort assignments."}
            </p>
          </div>
          {isAdmin && (
            <span className="w-fit rounded-full border border-primary/20 px-2.5 py-1 text-[11px] font-semibold text-primary">
              {role === "superadmin" ? "Superadmin" : "Administrator"}
            </span>
          )}
        </div>
      </Reveal>

      {dashboard.isError && (
        <Reveal i={2}>
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/[0.035] px-4 py-3 text-sm"
          >
            <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
            <p className="min-w-0 flex-1 text-muted-foreground">
              We couldn’t load the teaching overview. Your access has not changed; try again.
            </p>
            <button
              type="button"
              onClick={() => void dashboard.refetch()}
              className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Retry
            </button>
          </div>
        </Reveal>
      )}

      <Reveal i={3} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {metrics.map(({ label, value }) => (
          <Stat
            key={label}
            label={label}
            value={value == null ? "—" : new Intl.NumberFormat("en-NG").format(value)}
            loading={dashboard.isPending}
          />
        ))}
      </Reveal>

      <Reveal i={4}>
        <Panel
          title="Upcoming live sessions"
          action={
            <span className="text-xs text-muted-foreground">
              {stats ? `${stats.upcomingSessions} upcoming` : "Live schedule"}
            </span>
          }
        >
          {dashboard.isPending ? (
            <div className="space-y-4" aria-label="Loading sessions" aria-busy="true">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <div className="size-10 animate-pulse rounded-xl bg-secondary" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-secondary" />
                  </div>
                </div>
              ))}
            </div>
          ) : dashboard.data?.upcomingSessions.length ? (
            <ul className="divide-y divide-border">
              {dashboard.data.upcomingSessions.map((session) => (
                <SessionRow key={session.id} session={session} />
              ))}
            </ul>
          ) : (
            <div className="grid place-items-center py-8 text-center">
              <CalendarClock className="size-5 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm font-medium text-foreground">No upcoming sessions</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                {isAdmin
                  ? "There are no scheduled or live sessions across the organisation right now."
                  : "Sessions scheduled for your assigned cohorts will appear here."}
              </p>
            </div>
          )}
        </Panel>
      </Reveal>
    </div>
  );
}
