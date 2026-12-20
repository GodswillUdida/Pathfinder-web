"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Users,
  Video,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  finalizeInstructorAttendance,
  getInstructorSession,
  getInstructorSessionAttendance,
  initializeInstructorAttendance,
  openInstructorAttendanceQr,
  reconcileInstructorAttendance,
  submitInstructorAttendanceSheet,
  transitionInstructorSession,
} from "@/features/instructor/api";

function dateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date to be confirmed"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeStyle: "short" }).format(date);
}

function secondsLabel(value: number) {
  const minutes = Math.floor(Math.max(0, value) / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function InstructorSessionDetailPage({ sessionId }: { sessionId: string }) {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [qrToken, setQrToken] = useState<{ token: string; expiresAt: string } | null>(null);
  const [manualMarkOverrides, setManualMarkOverrides] = useState<{ sessionId: string; marks: Record<string, boolean> }>({ sessionId, marks: {} });

  const sessionQuery = useQuery({
    queryKey: ["instructor", "sessions", sessionId],
    queryFn: () => getInstructorSession(sessionId),
    staleTime: 30_000,
    retry: 1,
  });

  const session = sessionQuery.data;
  const attendanceQuery = useQuery({
    queryKey: ["instructor", "sessions", sessionId, "attendance"],
    queryFn: () => getInstructorSessionAttendance(sessionId),
    enabled: Boolean(session?.attendanceEnabled),
    staleTime: 15_000,
    retry: 1,
  });

  const overrides = manualMarkOverrides.sessionId === sessionId
    ? manualMarkOverrides.marks
    : {};
  const manualMarks = Object.fromEntries(
    (attendanceQuery.data?.records ?? []).map((record) => [
      record.userId,
      overrides[record.userId] ?? ["PRESENT", "LATE", "LEFT_EARLY"].includes(record.outcome),
    ]),
  );

  const setManualMark = (userId: string, present: boolean) => {
    setManualMarkOverrides((current) => ({
      sessionId,
      marks: {
        ...(current.sessionId === sessionId ? current.marks : {}),
        [userId]: present,
      },
    }));
  };

  const refreshAttendance = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["instructor", "sessions", sessionId, "attendance"],
    });
    setManualMarkOverrides({ sessionId, marks: {} });
  };

  const refreshSession = () => queryClient.invalidateQueries({
    queryKey: ["instructor", "sessions", sessionId],
  });

  const initializeMutation = useMutation({
    mutationFn: () => initializeInstructorAttendance(sessionId),
    onSuccess: async (result) => {
      setNotice(`Roster ready: ${result.rosterSize} eligible learners, ${result.created} new records.`);
      await refreshAttendance();
    },
  });

  const qrMutation = useMutation({
    mutationFn: () => openInstructorAttendanceQr(sessionId),
    onSuccess: (result) => {
      setQrToken({ token: result.token, expiresAt: result.expiresAt });
      setNotice("A check-in token has been generated. Share it only with learners attending this session.");
    },
  });

  const sheetMutation = useMutation({
    mutationFn: () => submitInstructorAttendanceSheet(
      sessionId,
      (attendanceQuery.data?.records ?? [])
        .filter((record) => record.outcome !== "EXCUSED" && !record.finalizedAt)
        .map((record) => ({ userId: record.userId, present: manualMarks[record.userId] ?? false })),
    ),
    onSuccess: async () => {
      setNotice("Manual attendance has been saved.");
      await refreshAttendance();
    },
  });

  const finalizeMutation = useMutation({
    mutationFn: () => finalizeInstructorAttendance(sessionId),
    onSuccess: async () => {
      setNotice("Attendance has been finalized.");
      await refreshAttendance();
    },
  });

  const reconcileMutation = useMutation({
    mutationFn: () => reconcileInstructorAttendance(sessionId),
    onSuccess: async () => {
      setNotice("Attendance has been reconciled.");
      await refreshAttendance();
    },
  });

  const transitionMutation = useMutation({
    mutationFn: (status: "LIVE" | "ENDED" | "CANCELLED") =>
      transitionInstructorSession(sessionId, status),
    onSuccess: async (updated) => {
      setNotice(`Session status changed to ${updated.status.toLowerCase()}.`);
      await Promise.all([
        refreshSession(),
        queryClient.invalidateQueries({ queryKey: ["instructor", "sessions"] }),
        refreshAttendance(),
      ]);
    },
  });

  const mutations = [initializeMutation, qrMutation, sheetMutation, finalizeMutation, reconcileMutation, transitionMutation];
  const mutationError = mutations.find((mutation) => mutation.isError)?.error;
  const isBusy = mutations.some((mutation) => mutation.isPending);

  if (sessionQuery.isPending) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="h-7 w-40 animate-pulse rounded bg-secondary" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (sessionQuery.isError || !session) {
    return (
      <div className="mx-auto max-w-6xl">
        <Panel>
          <div className="py-10 text-center">
            <h1 className="text-base font-semibold text-foreground">Session unavailable</h1>
            <p role="alert" className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              This session could not be loaded. It may have been removed or may no longer be assigned to your cohorts.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={() => void sessionQuery.refetch()} className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">Try again</button>
              <Link href="/instructor/sessions" className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Back to sessions</Link>
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  const attendance = attendanceQuery.data;
  const editableRecords = (attendance?.records ?? []).filter((record) => record.outcome !== "EXCUSED" && !record.finalizedAt);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Live sessions / Session details"
          title={session.title}
          description={session.description || "Session details, assigned cohorts and attendance management."}
          actions={
            <Link href="/instructor/sessions" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft className="size-4" aria-hidden /> All sessions
            </Link>
          }
        />
      </Reveal>

      <Reveal i={1}>
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{session.status.toLowerCase()}</span>
                <span className="text-xs font-medium text-muted-foreground">{session.provider.toLowerCase().replaceAll("_", " ")}</span>
              </div>
              <p className="mt-3 flex items-center gap-2 text-sm text-foreground"><CalendarClock className="size-4 text-muted-foreground" aria-hidden />{dateTime(session.startsAt)}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Clock3 className="size-4" aria-hidden />Ends {dateTime(session.endsAt)}</p>
              <p className="mt-2 text-sm text-muted-foreground">{session.course?.title || "General teaching session"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{session.cohorts.map(({ cohort }) => cohort.name).join(", ")}</p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Video className="size-5" aria-hidden /></span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            {session.status === "SCHEDULED" ? (
              <button type="button" disabled={isBusy} onClick={() => transitionMutation.mutate("LIVE")} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">Start session</button>
            ) : null}
            {session.status === "LIVE" ? (
              <button type="button" disabled={isBusy} onClick={() => transitionMutation.mutate("ENDED")} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">End session</button>
            ) : null}
            {["SCHEDULED", "LIVE"].includes(session.status) ? (
              <button type="button" disabled={isBusy} onClick={() => transitionMutation.mutate("CANCELLED")} className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Cancel session</button>
            ) : null}
            {session.joinUrl ? (
              <a href={session.joinUrl} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted">
                Join meeting <ExternalLink className="size-3.5" aria-hidden />
              </a>
            ) : null}
          </div>

          {session.passcode ? <p className="mt-3 text-xs text-muted-foreground">Meeting passcode: <span className="font-semibold text-foreground">{session.passcode}</span></p> : null}
        </section>
      </Reveal>

      {notice ? <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">{notice}</p> : null}
      {mutationError instanceof Error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{mutationError.message}</p> : null}

      {session.attendanceEnabled ? (
        <Reveal i={2}>
          <Panel title="Attendance operations" action={<span className="text-xs text-muted-foreground">{attendance?.summary.total ?? session._count.attendances} records</span>}>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={isBusy} onClick={() => initializeMutation.mutate()} className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Initialize roster</button>
              {session.qrAttendanceEnabled ? <button type="button" disabled={isBusy} onClick={() => qrMutation.mutate()} className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Generate check-in token</button> : null}
              <button type="button" disabled={isBusy || !attendance?.records.length} onClick={() => reconcileMutation.mutate()} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"><RefreshCw className="size-3.5" aria-hidden /> Reconcile</button>
              <button type="button" disabled={isBusy || !attendance?.records.length} onClick={() => finalizeMutation.mutate()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"><CheckCircle2 className="size-3.5" aria-hidden /> Finalize attendance</button>
            </div>

            {qrToken ? (
              <div className="mt-4 rounded-xl border border-border bg-background p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Temporary check-in token</p>
                <p className="mt-2 break-all font-mono text-sm font-semibold text-foreground">{qrToken.token}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">Expires {dateTime(qrToken.expiresAt)}</p>
                  <button type="button" onClick={() => void navigator.clipboard?.writeText(qrToken.token)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"><Copy className="size-3.5" aria-hidden /> Copy token</button>
                </div>
              </div>
            ) : null}

            {attendanceQuery.isPending ? (
              <div className="mt-5 space-y-3" role="status">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-secondary" />)}</div>
            ) : attendanceQuery.isError ? (
              <div className="mt-5 rounded-lg border border-border p-4 text-sm text-muted-foreground">
                <p role="alert">Attendance records could not be loaded.</p>
                <button type="button" onClick={() => void attendanceQuery.refetch()} className="mt-2 font-semibold text-primary hover:underline">Retry</button>
              </div>
            ) : attendance ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-border bg-background p-3"><p className="text-xs text-muted-foreground">Coverage</p><p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{attendance.summary.coverage}%</p></div>
                  <div className="rounded-lg border border-border bg-background p-3"><p className="text-xs text-muted-foreground">Qualified</p><p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{attendance.summary.qualified}</p></div>
                  <div className="rounded-lg border border-border bg-background p-3"><p className="text-xs text-muted-foreground">Absent</p><p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{attendance.summary.absent}</p></div>
                  <div className="rounded-lg border border-border bg-background p-3"><p className="text-xs text-muted-foreground">Unverified</p><p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{attendance.summary.unverified}</p></div>
                </div>

                {attendance.records.length ? (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[38rem] text-left text-sm">
                      <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="pb-3 pr-4 font-medium">Learner</th><th className="pb-3 pr-4 font-medium">Outcome</th><th className="pb-3 pr-4 font-medium">Time attended</th><th className="pb-3 font-medium">Manual mark</th></tr></thead>
                      <tbody className="divide-y divide-border">
                        {attendance.records.map((record) => (
                          <tr key={record.id}>
                            <td className="py-3 pr-4"><p className="font-medium text-foreground">{record.user.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{record.user.email}</p></td>
                            <td className="py-3 pr-4"><span className="rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{record.outcome.toLowerCase().replaceAll("_", " ")}</span></td>
                            <td className="py-3 pr-4 text-xs tabular-nums text-muted-foreground">{secondsLabel(record.attendedSeconds)}{record.requiredSeconds ? ` / ${secondsLabel(record.requiredSeconds)} required` : ""}</td>
                            <td className="py-3">
                              {record.outcome === "EXCUSED" || record.finalizedAt ? <span className="text-xs text-muted-foreground">{record.outcome === "EXCUSED" ? "Excused" : "Finalized"}</span> : (
                                <label className="inline-flex items-center gap-2 text-xs text-foreground">
                                  <input type="checkbox" checked={manualMarks[record.userId] ?? false} onChange={(event) => setManualMark(record.userId, event.target.checked)} className="size-4 rounded border-input accent-primary" />
                                  Present
                                </label>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {editableRecords.length ? <div className="mt-4 flex justify-end border-t border-border pt-4"><button type="button" disabled={isBusy} onClick={() => sheetMutation.mutate()} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">Save manual attendance</button></div> : null}
                  </div>
                ) : (
                  <div className="mt-5 grid justify-items-center rounded-xl border border-dashed border-border py-10 text-center">
                    <Users className="size-6 text-muted-foreground" aria-hidden />
                    <p className="mt-3 text-sm font-semibold text-foreground">Roster not initialized</p>
                    <p className="mt-1 text-sm text-muted-foreground">Initialize the roster to load eligible learners for this session.</p>
                  </div>
                )}
              </>
            ) : null}
          </Panel>
        </Reveal>
      ) : (
        <Panel>
          <div className="flex items-center gap-3 py-4">
            <ShieldCheck className="size-5 text-muted-foreground" aria-hidden />
            <div><p className="text-sm font-semibold text-foreground">Attendance is disabled</p><p className="mt-1 text-xs text-muted-foreground">This session does not have attendance tracking enabled.</p></div>
          </div>
        </Panel>
      )}
    </div>
  );
}
