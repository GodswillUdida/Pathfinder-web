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
import { getInstructorAnnouncements } from "@/features/instructor/api";

const CAPABILITIES = [
  {
    icon: BookOpen,
    title: "Course delivery",
    description:
      "Manage the curriculum and learning materials for courses assigned to you.",
    state: "Assignment-scoped",
  },
  {
    icon: GraduationCap,
    title: "Learner support",
    description:
      "Follow learner activity and support the cohorts you are responsible for.",
    state: "Assignment-scoped",
  },
  {
    icon: Video,
    title: "Live teaching",
    description:
      "Work with scheduled sessions, host access and session lifecycle.",
    state: "Backend available",
  },
  {
    icon: ClipboardCheck,
    title: "Attendance",
    description:
      "Manage session rosters and review attendance for sessions you host or manage.",
    state: "Backend available",
  },
  {
    icon: MessagesSquare,
    title: "Cohort communication",
    description:
      "Publish cohort announcements and participate in assigned community spaces.",
    state: "Partially available",
  },
  {
    icon: CalendarDays,
    title: "Teaching schedule",
    description:
      "See upcoming sessions connected to your assigned cohorts.",
    state: "Assignment-scoped",
  },
] as const;

export function InstructorOverview() {
  const { user } = useAuth();
  const announcementsQuery = useQuery({
    queryKey: ["instructor", "announcements"],
    queryFn: getInstructorAnnouncements,
    staleTime: 60_000,
    retry: 1,
  });
  const role = normalizeRole(user?.role);
  const firstName =
    user?.name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "there";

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
                assigned to your account. Your workspace will only surface records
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
              <h3 className="mt-4 text-sm font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-5 text-muted-foreground">
                {description}
              </p>
            </article>
          ))}
        </div>
      </Reveal>

      <Reveal i={3}>
        <Panel title="Recent announcements" description="Updates for cohorts assigned to your instructor account.">
          {announcementsQuery.isPending ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading assigned-cohort announcements…</p>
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
                    <h3 className="min-w-0 flex-1 text-sm font-semibold text-foreground">
                      {announcement.title}
                    </h3>
                    <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {announcement.status.toLowerCase().replaceAll("_", " ")}
                    </span>
                    {announcement.isPinned ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">Pinned</span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-muted-foreground">
                    {announcement.body}
                  </p>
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
                Published and draft announcements for your assigned cohorts will appear here.
              </p>
            </div>
          )}
        </Panel>
      </Reveal>

      <Reveal i={4}>
        <Panel>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-warning/10 text-warning">
              <CalendarDays className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-foreground">
                Course and cohort directory
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
                The current API enforces instructor ownership for course operations and assignment-based access for cohort operations, but does not expose a dedicated endpoint to list every course and cohort assigned to you. This overview therefore loads only the instructor-scoped announcement feed and does not infer assignments from public course or student membership endpoints.
              </p>
            </div>
          </div>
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
