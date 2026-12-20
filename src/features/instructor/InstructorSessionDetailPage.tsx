"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, ExternalLink, Video } from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorSession, transitionInstructorSession } from "./api";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeStyle: "short" }).format(date);
}

export function InstructorSessionDetailPage({ sessionId }: { sessionId: string }) {
  const client = useQueryClient();
  const session = useQuery({
    queryKey: ["instructor", "sessions", sessionId],
    queryFn: () => fetchInstructorSession(sessionId),
    staleTime: 30_000,
    retry: 1,
  });
  const transition = useMutation({
    mutationFn: (status: "LIVE" | "ENDED" | "CANCELLED") =>
      transitionInstructorSession(sessionId, status),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["instructor", "sessions"] }),
        client.invalidateQueries({ queryKey: ["instructor", "sessions", sessionId] }),
      ]);
    },
  });

  if (session.isPending) {
    return <div className="mx-auto max-w-5xl space-y-5"><div className="h-5 w-32 animate-pulse rounded bg-secondary" /><div className="h-32 animate-pulse rounded-2xl bg-secondary" /></div>;
  }

  if (session.isError || !session.data) {
    return (
      <div className="mx-auto max-w-5xl">
        <Panel title="Session unavailable">
          <p role="alert" className="text-sm text-destructive">{session.error instanceof Error ? session.error.message : "Could not load this live session."}</p>
          <button type="button" onClick={() => void session.refetch()} className="mt-3 text-sm font-semibold text-primary hover:underline">Try again</button>
        </Panel>
      </div>
    );
  }

  const item = session.data;
  const cohorts = item.cohorts.map(({ cohort }) => cohort.name);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Reveal>
        <Link href="/instructor/sessions" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowLeft className="size-4" aria-hidden /> Back to live sessions
        </Link>
        <div className="mt-4">
          <PageHeader
            eyebrow="Teaching operations"
            title={item.title}
            description={item.description ?? "Session details, delivery information and attendance."}
            actions={
              <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                {item.status.toLowerCase()}
              </span>
            }
          />
        </div>
      </Reveal>

      <div className="grid gap-4 md:grid-cols-3">
        <Reveal i={1}><Panel><div className="flex items-center gap-2 text-muted-foreground"><CalendarClock className="size-4" aria-hidden /><span className="text-xs font-medium uppercase tracking-wide">Starts</span></div><p className="mt-2 text-sm font-semibold text-foreground">{formatDate(item.startsAt)}</p></Panel></Reveal>
        <Reveal i={2}><Panel><div className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4" aria-hidden /><span className="text-xs font-medium uppercase tracking-wide">Ends</span></div><p className="mt-2 text-sm font-semibold text-foreground">{formatDate(item.endsAt)}</p></Panel></Reveal>
        <Reveal i={3}><Panel><div className="flex items-center gap-2 text-muted-foreground"><Video className="size-4" aria-hidden /><span className="text-xs font-medium uppercase tracking-wide">Delivery</span></div><p className="mt-2 text-sm font-semibold text-foreground">{item.deliveryMode.toLowerCase()} · {item.provider.replaceAll("_", " ").toLowerCase()}</p></Panel></Reveal>
      </div>

      <Reveal i={4}>
        <Panel title="Session access">
          <div className="flex flex-wrap items-center gap-3">
            {item.joinUrl ? <a href={item.joinUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Open meeting <ExternalLink className="size-3.5" aria-hidden /></a> : <p className="text-sm text-muted-foreground">No external meeting link is configured.</p>}
            {item.attendanceEnabled ? <Link href={`/instructor/sessions/${item.id}/attendance`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/50"><CheckCircle2 className="size-4" aria-hidden /> Manage attendance</Link> : null}
          </div>
          <dl className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">Course</dt><dd className="mt-1 text-sm font-medium text-foreground">{item.course?.title ?? "Not linked"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Cohorts</dt><dd className="mt-1 text-sm font-medium text-foreground">{cohorts.length ? cohorts.join(", ") : "No cohorts linked"}</dd></div>
          </dl>
        </Panel>
      </Reveal>

      <Reveal i={5}>
        <Panel title="Session lifecycle">
          <div className="flex flex-wrap gap-2">
            {item.status === "SCHEDULED" ? <button type="button" onClick={() => transition.mutate("LIVE")} disabled={transition.isPending} className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">Start session</button> : null}
            {item.status === "LIVE" ? <button type="button" onClick={() => transition.mutate("ENDED")} disabled={transition.isPending} className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">End session</button> : null}
            {item.status === "SCHEDULED" || item.status === "LIVE" ? <button type="button" onClick={() => transition.mutate("CANCELLED")} disabled={transition.isPending} className="h-9 rounded-lg border border-destructive/30 px-3 text-xs font-semibold text-destructive disabled:opacity-50">Cancel session</button> : null}
            {!["SCHEDULED", "LIVE"].includes(item.status) ? <p className="text-sm text-muted-foreground">This session has reached a terminal state.</p> : null}
          </div>
          {transition.isError ? <p role="alert" className="mt-3 text-sm text-destructive">{transition.error.message}</p> : null}
        </Panel>
      </Reveal>
    </div>
  );
}
