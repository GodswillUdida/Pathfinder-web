"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardList,
  FolderKanban,
  GraduationCap,
  Megaphone,
  MessagesSquare,
  RefreshCw,
  ShieldCheck,
  UserRoundCog,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { getAdminDashboardData } from "@/features/admin/api";
import { PageHeader, Reveal } from "@/features/dashboard/parts";

const numberFormat = new Intl.NumberFormat("en-NG");

function formatCount(value: number | null | undefined) {
  return value == null ? "—" : numberFormat.format(value);
}

function WorkspaceLink({
  href,
  label,
  description,
  icon: Icon,
}: {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-[4.25rem] items-center gap-3 border-b border-border/80 py-3 outline-none transition-colors last:border-b-0 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
        <Icon className="size-[17px]" strokeWidth={1.8} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{description}</span>
      </span>
      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
    </Link>
  );
}

interface WorkspaceEntry {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const WORKSPACE_GROUPS: { label: string; items: WorkspaceEntry[] }[] = [
  {
    label: "Learning delivery",
    items: [
      { href: "/admin/programs", label: "Programmes", description: "Create and publish learning paths", icon: FolderKanban },
      { href: "/admin/courses", label: "Courses", description: "Course records and curriculum", icon: BookOpen },
      { href: "/admin/cohorts", label: "Cohorts", description: "Membership, seats and instructors", icon: CalendarClock },
      { href: "/admin/students", label: "Learners", description: "Student records and progress", icon: GraduationCap },
    ],
  },
  {
    label: "Teaching operations",
    items: [
      { href: "/admin/sessions", label: "Live sessions", description: "Scheduling and attendance", icon: Video },
      { href: "/admin/announcements", label: "Announcements", description: "Publish learner updates", icon: Megaphone },
      { href: "/admin/community", label: "Cohort chat", description: "Organisation-wide cohort discussions", icon: MessagesSquare },
    ],
  },
  {
    label: "Admissions & records",
    items: [
      { href: "/admin/applications", label: "Applications", description: "Review admission records", icon: ClipboardList },
      { href: "/admin/enrollments", label: "Enrollments", description: "Grant and manage course access", icon: Users },
      { href: "/admin/team", label: "User directory", description: "Accounts and current roles", icon: UserRoundCog },
      { href: "/admin/certificates", label: "Certificates", description: "Issue eligible certificates", icon: Award },
    ],
  },
];

export function AdminDashboard() {
  const query = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: getAdminDashboardData,
    staleTime: 60_000,
    retry: 1,
  });

  const data = query.data;
  const teaching = data?.teaching?.statistics;
  const applicants = data?.applicants;

  const metrics = [
    { label: "Active learners", value: formatCount(teaching?.activeStudents), hint: "Across managed cohorts" },
    { label: "Programmes", value: formatCount(data?.programmes), hint: "Catalogue records" },
    { label: "Courses", value: formatCount(teaching?.assignedCourses), hint: "Organisation-wide" },
    { label: "Cohorts", value: formatCount(teaching?.assignedCohorts), hint: "Managed learning groups" },
    { label: "Upcoming sessions", value: formatCount(teaching?.upcomingSessions), hint: "Scheduled or live" },
    { label: "User accounts", value: formatCount(data?.users), hint: "Registered platform users" },
  ];

  const activity = [
    ["Upcoming sessions", teaching?.upcomingSessions],
    ["Pending sessions", teaching?.pendingSessions],
    ["Completed sessions", teaching?.completedSessions],
    ["Announcements", data?.announcements],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[88rem] space-y-8">
      <Reveal>
        <PageHeader
          eyebrow="Administration"
          title="Operations overview"
          description="Admissions, learning delivery and organisation-wide activity in one place."
          actions={
            <button
              type="button"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className={query.isFetching ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
              Refresh
            </button>
          }
        />
      </Reveal>

      {query.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 border-y border-destructive/25 bg-destructive/[0.035] px-1 py-3 text-sm">
          <ShieldCheck className="size-4 shrink-0 text-destructive" aria-hidden />
          <p className="min-w-0 flex-1 text-muted-foreground">
            The overview could not be refreshed. Your individual workspaces remain available.
          </p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="min-h-9 px-2 text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      ) : null}

      <Reveal i={1}>
        <section aria-label="Organisation snapshot" aria-busy={query.isPending}>
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="pf-eyebrow">Organisation snapshot</p>
              <h2 className="mt-1 font-display text-base font-semibold tracking-tight text-foreground">At a glance</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              {query.isFetching ? "Updating figures…" : "Live operational totals"}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-6">
            {metrics.map((metric, index) => (
              <div
                key={metric.label}
                className={`min-w-0 border-border py-4 ${index % 2 === 0 ? "border-r pr-4" : "pl-4"} sm:border-r sm:pr-4 sm:pl-0 lg:border-r lg:pl-4 lg:first:pl-0 lg:last:border-r-0`}
              >
                <dt className="text-xs font-medium text-muted-foreground">{metric.label}</dt>
                {query.isPending ? (
                  <dd className="mt-2 h-7 w-16 animate-pulse rounded-sm bg-muted" />
                ) : (
                  <dd className="mt-1.5 font-display text-[clamp(1.35rem,2vw,1.7rem)] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                    {metric.value}
                  </dd>
                )}
                <dd className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{metric.hint}</dd>
              </div>
            ))}
          </dl>
        </section>
      </Reveal>

      <div className="grid gap-8 border-y border-border py-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.65fr)] lg:gap-10">
        <Reveal i={2}>
          <section aria-labelledby="admissions-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="pf-eyebrow">Admissions</p>
                <h2 id="admissions-heading" className="mt-1 font-display text-base font-semibold tracking-tight text-foreground">
                  Application pipeline
                </h2>
              </div>
              <Link
                href="/admin/applications"
                className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                Review applications <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            {applicants ? (
              <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-5">
                {[
                  { label: "Total applications", value: applicants.total },
                  { label: "Pending", value: applicants.pending },
                  { label: "Reviewed", value: applicants.reviewed },
                  { label: "Approved", value: applicants.approved },
                  { label: "Rejected", value: applicants.rejected },
                ].map((item) => (
                  <div key={item.label} className="min-w-0">
                    <p className="font-display text-2xl font-semibold leading-none tabular-nums text-foreground">
                      {numberFormat.format(item.value)}
                    </p>
                    <p className="mt-2 text-xs leading-4 text-muted-foreground">{item.label}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                {query.isPending ? "Loading admissions statistics…" : "Admissions statistics are unavailable right now."}
              </p>
            )}
          </section>
        </Reveal>

        <Reveal i={3}>
          <section aria-labelledby="teaching-heading" className="lg:border-l lg:border-border lg:pl-8">
            <p className="pf-eyebrow">Learning delivery</p>
            <h2 id="teaching-heading" className="mt-1 font-display text-base font-semibold tracking-tight text-foreground">
              Teaching activity
            </h2>
            <dl className="mt-3 divide-y divide-border">
              {activity.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 py-3 first:pt-2 last:pb-1">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-foreground">
                    {formatCount(typeof value === "number" ? value : null)}
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              href="/admin/sessions"
              className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open teaching operations <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </section>
        </Reveal>
      </div>

      <Reveal i={4}>
        <section aria-labelledby="workspaces-heading">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
            <div>
              <p className="pf-eyebrow">Workspace directory</p>
              <h2 id="workspaces-heading" className="mt-1 font-display text-base font-semibold tracking-tight text-foreground">
                Manage operations
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">Choose an area to manage.</p>
          </div>
          <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
            {WORKSPACE_GROUPS.map((group) => (
              <section key={group.label} aria-label={group.label} className="min-w-0 pt-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {group.label}
                </h3>
                <div className="mt-2">
                  {group.items.map((item) => (
                    <WorkspaceLink key={item.href} {...item} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      </Reveal>

      {data?.sourceErrors.length ? (
        <Reveal i={5}>
          <div role="status" className="border-l-2 border-warning/70 pl-4 py-1">
            <p className="text-sm font-semibold text-foreground">Some figures are unavailable</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              These data sources did not respond: {data.sourceErrors.join(", ")}. Missing figures are left blank rather than estimated.
            </p>
          </div>
        </Reveal>
      ) : null}

      <Reveal i={6}>
        <details className="group border-t border-border pt-4">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Administrative access and API boundaries
            <span className="text-xs transition-transform group-open:rotate-180" aria-hidden>⌄</span>
          </summary>
          <div className="grid gap-4 border-l-2 border-border py-3 pl-4 text-sm leading-6 text-muted-foreground md:grid-cols-2">
            <p>
              Admins and superadmins have organisation-wide teaching permissions in this workspace. Ordinary instructors remain restricted to their assigned cohorts and courses. Backend authorization remains authoritative.
            </p>
            <p>
              Payment verification is buyer-owned. The current backend does not expose an admin payment/refund listing, role editing, organisation settings, promotions, financial reporting or meeting-account administration.
            </p>
          </div>
        </details>
      </Reveal>
    </div>
  );
}
