"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal, Stat } from "@/features/dashboard/parts";
import {
  fetchInstructorSession,
  fetchInstructorSessionAttendance,
  finalizeInstructorSessionAttendance,
  initializeInstructorAttendanceRoster,
  openInstructorQrAttendance,
  reconcileInstructorAttendance,
  submitInstructorAttendanceSheet,
  type InstructorAttendanceRow,
} from "./api";

const COUNTS_AS_PRESENT = new Set(["PRESENT", "LATE", "LEFT_EARLY"]);

function isLocked(row: InstructorAttendanceRow): boolean {
  return row.state === "FINALIZED" || row.outcome === "EXCUSED";
}

export function InstructorAttendancePage({ sessionId }: { sessionId: string }) {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const queryClient = useQueryClient();
  const [presentByUser, setPresentByUser] = useState<Record<string, boolean>>({});
  const [qrToken, setQrToken] = useState<{ token: string; expiresAt: string } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [operationNotice, setOperationNotice] = useState("");

  const session = useQuery({
    queryKey: ["instructor-session", sessionId],
    queryFn: () => fetchInstructorSession(sessionId),
    staleTime: 30_000,
  });
  const attendance = useQuery({
    queryKey: ["instructor-attendance", sessionId],
    queryFn: () => fetchInstructorSessionAttendance(sessionId),
    staleTime: 15_000,
  });

  const refreshAttendance = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["instructor-attendance", sessionId] }),
      queryClient.invalidateQueries({ queryKey: ["instructor-session", sessionId] }),
      queryClient.invalidateQueries({ queryKey: ["instructor-dashboard"] }),
    ]);
  };

  const initialize = useMutation({
    mutationFn: () => initializeInstructorAttendanceRoster(sessionId),
    onSuccess: refreshAttendance,
  });
  const saveSheet = useMutation({
    mutationFn: () => submitInstructorAttendanceSheet(
      sessionId,
      (attendance.data ?? [])
        .filter((row) => !isLocked(row))
        .map((row) => ({ userId: row.userId, present: presentByUser[row.userId] ?? COUNTS_AS_PRESENT.has(row.outcome) })),
    ),
    onSuccess: async () => {
      setPresentByUser({});
      await refreshAttendance();
    },
  });
  const finalize = useMutation({
    mutationFn: () => finalizeInstructorSessionAttendance(sessionId),
    onSuccess: refreshAttendance,
  });
  const openQr = useMutation({
    mutationFn: () => openInstructorQrAttendance(sessionId),
    onSuccess: (result) => { setQrToken(result); setCopiedToken(false); setOperationNotice("A new check-in token was generated. Share it only with attendees of this session."); },
  });
  const reconcile = useMutation({
    mutationFn: () => reconcileInstructorAttendance(sessionId),
    onSuccess: async (result) => { setOperationNotice("Reconciled " + result.reconciled + " attendance records."); await refreshAttendance(); },
  });

  const rows = attendance.data ?? [];
  const present = rows.filter((row) => COUNTS_AS_PRESENT.has(row.outcome)).length;
  const absent = rows.filter((row) => row.outcome === "ABSENT").length;
  const excused = rows.filter((row) => row.outcome === "EXCUSED").length;
  const editableCount = rows.filter((row) => !isLocked(row)).length;
  const busy = initialize.isPending || saveSheet.isPending || finalize.isPending || openQr.isPending || reconcile.isPending;
  const actionError = initialize.error ?? saveSheet.error ?? finalize.error ?? openQr.error ?? reconcile.error;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <Link
          href={isAdmin ? "/admin/sessions" : "/instructor/sessions"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to live sessions
        </Link>
        <div className="mt-4">
          <PageHeader
            eyebrow={isAdmin ? "Teaching operations · All cohorts" : "Teaching operations"}
            title={session.data?.title ?? "Session attendance"}
            description={
              session.data
                ? `${new Date(session.data.startsAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })} · ${session.data.cohorts.map(({ cohort }) => cohort.name).join(", ")}`
                : "Review the session roster and record attendance."
            }
          />
        </div>
      </Reveal>

      {isAdmin && (
        <Reveal i={1}>
          <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
            <p className="text-muted-foreground">
              You can manage attendance for sessions across all cohorts. Every operation is still checked by the API.
            </p>
          </div>
        </Reveal>
      )}

      {session.isError && (
        <Panel>
          <p role="alert" className="text-sm text-destructive">
            {session.error instanceof Error ? session.error.message : "Could not load this session."}
          </p>
          <button type="button" onClick={() => void session.refetch()} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            <RefreshCw className="size-3.5" aria-hidden /> Retry
          </button>
        </Panel>
      )}

      {session.data && !session.data.attendanceEnabled && (
        <Panel>
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 text-warning" aria-hidden />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Attendance is disabled</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Attendance tracking is disabled for this session, so no attendance records can be managed here.
              </p>
            </div>
          </div>
        </Panel>
      )}

      {session.data?.attendanceEnabled && (
        <>
          <Reveal i={2} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Roster size" value={String(rows.length)} loading={attendance.isPending} />
            <Stat label="Present" value={String(present)} loading={attendance.isPending} />
            <Stat label="Absent" value={String(absent)} loading={attendance.isPending} />
            <Stat label="Excused" value={String(excused)} loading={attendance.isPending} />
          </Reveal>

          <Reveal i={3}>
            <Panel
              title="Attendance register"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">{rows.length ? `${editableCount} editable` : "Roster not prepared"}</span>
                  {session.data?.qrAttendanceEnabled ? <button type="button" disabled={busy} onClick={() => openQr.mutate()} className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted/50 disabled:opacity-50">{openQr.isPending ? "Generating…" : "Generate check-in token"}</button> : null}
                  {rows.length ? <button type="button" disabled={busy} onClick={() => { if (window.confirm("Recalculate attendance totals for every learner in this session?")) reconcile.mutate(); }} className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted/50 disabled:opacity-50">{reconcile.isPending ? "Reconciling…" : "Reconcile totals"}</button> : null}
                </div>
              }
            >
              {operationNotice ? <p role="status" className="mb-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">{operationNotice}</p> : null}
              {qrToken ? <div className="mb-4 rounded-lg border border-border p-3"><p className="text-xs font-semibold text-foreground">Session check-in token</p><div className="mt-2 flex flex-wrap items-center gap-2"><code className="min-w-0 flex-1 break-all rounded bg-muted px-2 py-2 text-sm">{qrToken.token}</code><button type="button" className="h-9 rounded-lg border border-border px-3 text-xs font-semibold" onClick={() => { void navigator.clipboard.writeText(qrToken.token); setCopiedToken(true); }}>{copiedToken ? "Copied" : "Copy token"}</button></div><p className="mt-2 text-xs text-muted-foreground">Expires {new Date(qrToken.expiresAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}. This is a short-lived bearer token; share it only with the intended session attendees.</p></div> : null}
              {attendance.isPending ? (
                <div className="space-y-3" aria-busy="true" aria-label="Loading attendance roster">
                  {[0, 1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-secondary" />)}
                </div>
              ) : attendance.isError ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p role="alert" className="flex-1 text-sm text-destructive">
                    {attendance.error instanceof Error ? attendance.error.message : "Could not load attendance."}
                  </p>
                  <button type="button" onClick={() => void attendance.refetch()} className="text-sm font-semibold text-primary hover:underline">Retry</button>
                </div>
              ) : rows.length === 0 ? (
                <div className="grid place-items-center py-8 text-center">
                  <Users className="size-5 text-muted-foreground" aria-hidden />
                  <p className="mt-3 text-sm font-semibold text-foreground">Prepare the session roster</p>
                  <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                    Pathfinder will load eligible learners from the session’s cohorts. Existing attendance records will be preserved.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => initialize.mutate()}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ClipboardCheck className="size-4" aria-hidden />
                    {initialize.isPending ? "Preparing…" : "Prepare roster"}
                  </button>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[34rem] text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                          <th className="pb-3 pr-4 font-medium">Learner</th>
                          <th className="pb-3 pr-4 font-medium">Recorded status</th>
                          <th className="pb-3 text-right font-medium">Present</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {rows.map((row) => (
                          <tr key={row.id}>
                            <td className="py-3 pr-4">
                              <span className="block font-medium text-foreground">{row.user.name || "Unnamed learner"}</span>
                              <span className="block text-xs text-muted-foreground">{row.user.email}</span>
                            </td>
                            <td className="py-3 pr-4">
                              <span className="text-xs font-medium text-muted-foreground">
                                {row.outcome.replaceAll("_", " ").toLowerCase()}
                                {row.state === "FINALIZED" ? " · final" : ""}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              {row.outcome === "EXCUSED" ? (
                                <span className="text-xs text-muted-foreground">Excused</span>
                              ) : row.state === "FINALIZED" ? (
                                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                  <CheckCircle2 className="size-3.5" aria-hidden /> Locked
                                </span>
                              ) : (
                                <input
                                  type="checkbox"
                                  aria-label={`Mark ${row.user.name || row.user.email} present`}
                                  checked={presentByUser[row.userId] ?? COUNTS_AS_PRESENT.has(row.outcome)}
                                  onChange={(event) => setPresentByUser((current) => ({
                                    ...current,
                                    [row.userId]: event.target.checked,
                                  }))}
                                  className="size-4 rounded border-input accent-primary"
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <p className="text-xs text-muted-foreground">
                      Excused and finalized records are protected from manual-sheet updates.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy || editableCount === 0}
                        onClick={() => saveSheet.mutate()}
                        className="h-9 rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {saveSheet.isPending ? "Saving…" : "Save attendance"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Finalize all eligible attendance records? Finalized records will be locked.")) {
                            finalize.mutate();
                          }
                        }}
                        className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {finalize.isPending ? "Finalizing…" : "Finalize attendance"}
                      </button>
                    </div>
                  </div>
                </>
              )}
              {actionError && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {actionError instanceof Error ? actionError.message : "The attendance operation failed."}
                </p>
              )}
            </Panel>
          </Reveal>
        </>
      )}
    </div>
  );
}
