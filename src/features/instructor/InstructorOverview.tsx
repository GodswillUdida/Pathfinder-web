"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  MessagesSquare,
  ShieldCheck,
  Video,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  getInstructorAnnouncements,
  getInstructorDashboard,
} from "@/features/instructor/api";

const CAPABILITIES = [
  {
    icon: BookOpen,
    title: "Course delivery",
    description: "Manage the curriculum and learning materials for courses assigned to you.",
    state: "Assignment-scoped",
  },
  {
    icon: GraduationCap,
    title: "Learner support",
    description: "Follow learner activity and support the cohorts you are responsible for.",
    state: "Assignment-scoped",
  },
  {
    icon: Video,
    title: "Live teaching",
    description: "Work with scheduled sessions, host access and session lifecycle.",
    state: "Backend available",
  },
  {
    icon: ClipboardCheck,
    title: "Attendance",
    description: "Manage session rosters and review attendance for sessions you host or manage.",
    state: "Backend available",
  },
  {
    icon: MessagesSquare,
    title: "Cohort communication",
    description: "Publish cohort announcements and participate in assigned community spaces.",
    state: "Partially available",
  },
  {
    icon: CalendarDays,
    title: "Teaching schedule",
    description: "See upcoming sessions connected to your assigned cohorts.",
    state: "Assignment-scoped",
  },
] as const;

const numberFormat = new Intl.NumberFormat("en-NG");

function formatSessionDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be confirmed";
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {numberFormat.format(value)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function InstructorOverview() {
  const { user } = useAuth();
  const dashboardQuery = useQuery({
    queryKey: ["instructor", "dashboard"],
    queryFn: getInstructorDashboard,
    staleTime: 60_000,
    retry: 1,
  });
  const announcementsQuery = useQuery({
    queryKey: ["instructor", "announcements"],
    queryFn: getInstructorAnnouncements,
    staleTime: 60_000,
    retry: 1,
  });

  const role = normalizeRole(user?.role);
  const firstName =
    user?.name?.trim().split(/\\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "there";
  const statistics = dashboardQuery.data?.statistics;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <Reveal>
        <PageHeader
          eyebrow="Instructor workspace"
          title={<>Good to have you here, {firstName}.</>}
          description="Your teaching workspace brings course delivery, learner support and cohort operations into one place."
          actions={
            hasAdminPrivileges(role) ? (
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
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 border-l border-border/60 bg-secondary/35 lg:block" />
          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.55fr)] lg:items-center">
            <div className="max-w-2xl">
              <p className="pf-eyebrow">Teach with clarity</p>
              <h2 className="mt-2 max-w-xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Everything you teach, organised around your assignments.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                Pathfinder keeps instructor access tied to the courses and cohorts
                assigned to your account. Your workspace only surfaces records
                you are authorised to manage.
              </p>
            </div>
            <div className="relative rounded-xl border border-border bg-background/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck className="size-4 text-primary" aria-hidden />
                Assignment-based access
              </div>
              <p className="mt-2 text-sm leading-5 text-muted-foreground">
                Course ownership and cohort instructor assignments determine what
                you can view and manage. Administrator controls remain separate.
              </p>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal i={2}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="pf-eyebrow">At a glance</p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground">
              Your teaching activity
            </h2>
          </div>
          {dashboardQuery.isError ? (
            <button
              type="button"
              onClick={() => void dashboardQuery.refetch()}
              className="text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Retry dashboard
            </button>
          ) : null}
        </div>

        {dashboardQuery.isError ? (
          <div role="alert" className="mt-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            We couldn’t load your teaching statistics. Your other workspace features are still available.
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat
              label="Assigned courses"
              value={statistics?.assignedCourses ?? 0}
              hint="Courses you teach"
            />
            <Stat
              label="Assigned cohorts"
              value={statistics?.assignedCohorts ?? 0}
              hint="Groups you support"
            />
            <Stat
              label="Active learners"
              value={statistics?.activeStudents ?? 0}
              hint="Active cohort members"
            />
            <Stat
              label="Upcoming sessions"
              value={statistics?.upcomingSessions ?? 0}
              hint="Scheduled or live"
            />
            <Stat
              label="Completed sessions"
              value={statistics?.completedSessions ?? 0}
              hint="Sessions marked ended"
            />
            <Stat
              label="Pending sessions"
              value={statistics?.pendingSessions ?? 0}
              hint="Scheduled sessions"
            />
          </div>
        )}
        {dashboardQuery.isPending ? (
          <p className="mt-2 text-xs text-muted-foreground" role="status">
            Loading your latest teaching activity…
          </p>
        ) : null}
      </Reveal>

      <Reveal i={3}>
        <Panel title="Upcoming live sessions">
          {dashboardQuery.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading your schedule…</p>
          ) : dashboardQuery.isError ? (
            <p className="py-6 text-sm text-muted-foreground">Your schedule is temporarily unavailable.</p>
          ) : dashboardQuery.data?.upcomingSessions.length ? (
            <ul className="divide-y divide-border">
              {dashboardQuery.data.upcomingSessions.map((session) => (
                <li key={session.id} className="flex flex-col gap-2 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">{session.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {session.cohorts.map(({ cohort }) => cohort.name).join(", ") || "Assigned cohort"}
                    </p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-sm font-medium text-foreground">{formatSessionDate(session.startsAt)}</p>
                    <p className="mt-1 text-xs capitalize text-muted-foreground">
                      {session.status.toLowerCase()} · {session.deliveryMode.toLowerCase().replaceAll("_", " ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-7 text-center">
              <CalendarDays className="mx-auto size-5 text-muted-foreground" aria-hidden />
              <p className="mt-2 text-sm font-medium text-foreground">No upcoming sessions</p>
              <p className="mt-1 text-sm text-muted-foreground">Sessions assigned to your cohorts will appear here.</p>
            </div>
          )}
        </Panel>
      </Reveal>

      <Reveal i={4}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="pf-eyebrow">Teaching operations</p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground">
              Your teaching toolkit
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Capabilities depend on your current assignments.
          </p>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CAPABILITIES.map(({ icon: Icon, title, description, state }) => (
            <article
              key={title}
              className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-ring/35"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {state}
                </span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-foreground">{title}</h3>
              <p className="mt-1.5 text-sm leading-5 text-muted-foreground">{description}</p>
            </article>
          ))}
        </div>
      </Reveal>

      <Reveal i={5}>
        <Panel title="Recent announcements">
          {announcementsQuery.isPending ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading assigned announcements…</p>
          ) : announcementsQuery.isError ? (
            <div className="flex flex-col items-start gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p role="alert" className="text-sm text-muted-foreground">
                We couldn’t load your announcements. Your access and other workspace features are unaffected.
              </p>
              <button
                type="button"
                onClick={() => void announcementsQuery.refetch()}
                className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Try again
              </button>
            </div>
          ) : announcementsQuery.data?.length ? (
            <ul className="divide-y divide-border">
              {announcementsQuery.data.map((announcement) => (
                <li key={announcement.id} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="min-w-0 flex-1 text-sm font-semibold text-foreground">{announcement.title}</h3>
                    <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {announcement.status.toLowerCase().replaceAll("_", " ")}
                    </span>
                    {announcement.isPinned ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">Pinned</span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-muted-foreground">{announcement.body}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {announcement.publishedAt
                      ? "Published " + new Date(announcement.publishedAt).toLocaleDateString("en-NG", { dateStyle: "medium" })
                      : announcement.scheduledFor
                        ? "Scheduled " + new Date(announcement.scheduledFor).toLocaleDateString("en-NG", { dateStyle: "medium" })
                        : "Created " + new Date(announcement.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-foreground">No announcements yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Published and draft announcements for your assigned courses and cohorts will appear here.
              </p>
            </div>
          )}
        </Panel>
      </Reveal>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5" aria-hidden />
        Your role and backend permissions remain authoritative in every workspace.
        <span className="sr-only">No administrative permissions are implied.</span>
      </p>
    </div>
  );
}
