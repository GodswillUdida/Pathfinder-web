"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Clock3,
  Video,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { getInstructorSessions } from "@/features/instructor/api";

const PAGE_SIZE = 12;

function dateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date to be confirmed"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function duration(start: string, end: string) {
  const seconds = Math.max(0, (new Date(end).getTime() - new Date(start).getTime()) / 1000);
  const minutes = Math.round(seconds / 60);
  if (!minutes) return "Duration unavailable";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function InstructorSessionsPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const sessionsQuery = useQuery({
    queryKey: ["instructor", "sessions", { page, status }],
    queryFn: () => getInstructorSessions({ page, limit: PAGE_SIZE, status: status || undefined }),
    staleTime: 30_000,
    retry: 1,
  });

  const sessions = sessionsQuery.data?.sessions ?? [];
  const meta = sessionsQuery.data?.meta;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Teaching"
          title="Live sessions"
          description="Review sessions connected to your assigned cohorts and manage attendance."
          actions={
            <Link href="/instructor" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft className="size-4" aria-hidden /> Overview
            </Link>
          }
        />
      </Reveal>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Your teaching schedule</h2>
            <p className="mt-1 text-xs text-muted-foreground">{meta ? `${meta.total} sessions` : "Sessions assigned to your cohorts"}</p>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Status
            <select
              value={status}
              onChange={(event) => { setStatus(event.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">All sessions</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="LIVE">Live</option>
              <option value="ENDED">Ended</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
        </div>
      </Panel>

      {sessionsQuery.isPending ? (
        <div className="space-y-3" role="status">
          {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-xl border border-border bg-card" />)}
        </div>
      ) : sessionsQuery.isError ? (
        <Panel>
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-muted-foreground">We couldn’t load your teaching schedule.</p>
            <button type="button" onClick={() => void sessionsQuery.refetch()} className="mt-3 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">Try again</button>
          </div>
        </Panel>
      ) : sessions.length ? (
        <>
          <Reveal i={1}>
            <div className="space-y-3">
              {sessions.map((session) => (
                <Link
                  key={session.id}
                  href={`/instructor/sessions/${session.id}`}
                  className="group block rounded-xl border border-border bg-card p-4 outline-none transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-foreground group-hover:text-primary">{session.title}</h3>
                        <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{session.status.toLowerCase()}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {session.course?.title || "Teaching session"}
                        {session.course?.code ? ` · ${session.course.code}` : ""}
                      </p>
                    </div>
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Video className="size-4" aria-hidden /></span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5" aria-hidden />{dateTime(session.startsAt)}</span>
                    <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" aria-hidden />{duration(session.startsAt, session.endsAt)}</span>
                    <span className="min-w-0 flex-1">{session.cohorts.map(({ cohort }) => cohort.name).join(", ") || "Assigned cohorts"}</span>
                    <span className="font-semibold text-primary">View session <ArrowRight className="ml-1 inline size-3.5" aria-hidden /></span>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>

          {meta && meta.pages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Page {meta.page} of {meta.pages} · {meta.total} sessions</p>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1 || sessionsQuery.isFetching} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40"><ArrowLeft className="size-4" aria-hidden /> Previous</button>
                <button type="button" disabled={!meta.hasMore || sessionsQuery.isFetching} onClick={() => setPage((current) => current + 1)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">Next <ArrowRight className="size-4" aria-hidden /></button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <Panel>
          <div className="grid justify-items-center py-12 text-center">
            <CalendarClock className="size-6 text-muted-foreground" aria-hidden />
            <h2 className="mt-3 text-sm font-semibold text-foreground">No sessions found</h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{status ? "There are no sessions with this status." : "Live sessions connected to your assigned cohorts will appear here."}</p>
            {status ? <button type="button" onClick={() => setStatus("")} className="mt-4 text-sm font-semibold text-primary hover:underline">Clear filter</button> : null}
          </div>
        </Panel>
      )}
    </div>
  );
}
