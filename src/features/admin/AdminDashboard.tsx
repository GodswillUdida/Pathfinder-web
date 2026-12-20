"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  GraduationCap,
  Megaphone,
  ShieldCheck,
  Users,
  Video,
  RefreshCw,
  ClipboardList,
  FolderKanban,
  UserRoundCog,
  MessagesSquare,
} from "lucide-react";
import { getAdminDashboardData } from "@/features/admin/api";
import { ActionTile, PageHeader, Panel, Reveal, Stat } from "@/features/dashboard/parts";

const numberFormat = new Intl.NumberFormat("en-NG");

function formatCount(value: number | null | undefined) {
  return value == null ? "—" : numberFormat.format(value);
}

function WorkspaceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:border-ring/50 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      <ArrowUpRight className="size-3.5 text-muted-foreground" aria-hidden />
    </Link>
  );
}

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

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <Reveal>
        <PageHeader
          eyebrow="Administration"
          title="Platform overview"
          description="A live view of admissions, learning delivery and organisation-wide operations."
          actions={
            <button
              type="button"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted/50 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className={query.isFetching ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
              Refresh
            </button>
          }
        />
      </Reveal>

      {query.isError ? (
        <Reveal i={1}>
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <p className="min-w-0 flex-1 text-muted-foreground">
              The administrative overview could not be loaded. Individual workspaces remain available.
            </p>
            <button type="button" onClick={() => void query.refetch()} className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Try again
            </button>
          </div>
        </Reveal>
      ) : null}

      <Reveal i={1} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="Active learners" value={formatCount(teaching?.activeStudents)} hint="Across managed cohorts" loading={query.isPending} />
        <Stat label="Programmes" value={formatCount(data?.programmes)} hint="Catalogue records" loading={query.isPending} />
        <Stat label="Courses" value={formatCount(teaching?.assignedCourses)} hint="Organisation-wide" loading={query.isPending} />
        <Stat label="Cohorts" value={formatCount(teaching?.assignedCohorts)} hint="Managed learning groups" loading={query.isPending} />
        <Stat label="Upcoming sessions" value={formatCount(teaching?.upcomingSessions)} hint="Scheduled or live" loading={query.isPending} />
        <Stat label="User accounts" value={formatCount(data?.users)} hint="Registered platform users" loading={query.isPending} />
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Reveal i={2}>
          <Panel title="Admissions pipeline" action={<WorkspaceLink href="/admin/applications">Review applicants</WorkspaceLink>}>
            {applicants ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  ["Total", applicants.total],
                  ["Pending", applicants.pending],
                  ["Reviewed", applicants.reviewed],
                  ["Approved", applicants.approved],
                  ["Rejected", applicants.rejected],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{numberFormat.format(Number(value))}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-sm text-muted-foreground">Admissions statistics are unavailable right now.</p>
            )}
          </Panel>
        </Reveal>

        <Reveal i={3}>
          <Panel title="Teaching activity">
            <dl className="divide-y divide-border">
              {[
                ["Upcoming sessions", teaching?.upcomingSessions],
                ["Pending sessions", teaching?.pendingSessions],
                ["Completed sessions", teaching?.completedSessions],
                ["Announcements", data?.announcements],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-foreground">{formatCount(typeof value === "number" ? value : null)}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4">
              <WorkspaceLink href="/admin/sessions">Open teaching operations</WorkspaceLink>
            </div>
          </Panel>
        </Reveal>
      </div>

      <Reveal i={4}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="pf-eyebrow">Administration</p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground">Operational workspaces</h2>
          </div>
          <p className="text-xs text-muted-foreground">Access is enforced by backend role and resource policies.</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          <ActionTile href="/admin/programs" label="Programmes" hint="Create and publish" icon={FolderKanban} />
          <ActionTile href="/admin/courses" label="Courses" hint="Curriculum and delivery" icon={BookOpen} />
          <ActionTile href="/admin/cohorts" label="Cohorts" hint="Membership and instructors" icon={CalendarClock} />
          <ActionTile href="/admin/students" label="Learners" hint="Profiles and progress" icon={GraduationCap} />
          <ActionTile href="/admin/sessions" label="Live sessions" hint="Scheduling and attendance" icon={Video} />
          <ActionTile href="/admin/community" label="Cohort chat" hint="Organisation-wide cohort discussions" icon={MessagesSquare} />
          <ActionTile href="/admin/applications" label="Applications" hint="Review admission records" icon={ClipboardList} />
          <ActionTile href="/admin/announcements" label="Announcements" hint="Publish learner updates" icon={Megaphone} />
          <ActionTile href="/admin/enrollments" label="Enrollments" hint="Grant and manage access" icon={Users} />
          <ActionTile href="/admin/team" label="User directory" hint="Accounts and current roles" icon={UserRoundCog} />
          <ActionTile href="/admin/certificates" label="Certificates" hint="Issue eligible certificates" icon={Award} />
        </div>
      </Reveal>

      {data?.sourceErrors.length ? (
        <Reveal i={5}>
          <Panel title="Data availability">
            <p className="text-sm leading-6 text-muted-foreground">
              Some dashboard data sources did not respond: {data.sourceErrors.join(", ")}.
              Missing figures are left blank rather than estimated.
            </p>
          </Panel>
        </Reveal>
      ) : null}

      <Reveal i={6}>
        <p className="text-xs leading-5 text-muted-foreground">
          Payment verification remains buyer-owned; there is no admin payment/refund listing. Financial reporting, role editing, organisation settings, promotions and meeting-account administration are also not exposed by the current backend APIs, so they are intentionally not presented as working controls.
        </p>
      </Reveal>

      <Reveal i={7}>
        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <p className="text-sm font-semibold text-foreground">Administrative access</p>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                Admins and superadmins retain organisation-wide teaching permissions in this workspace.
                Instructor accounts remain restricted to their assigned cohorts and courses.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
