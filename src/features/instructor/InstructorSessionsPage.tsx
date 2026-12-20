"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CircleAlert,
  Clock3,
  Plus,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Video,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  createInstructorSession,
  fetchInstructorCohorts,
  fetchInstructorSessions,
  transitionInstructorSession,
  updateInstructorSession,
  type CreateInstructorSessionInput,
  type InstructorSession,
} from "./api";

type SessionStatusFilter = "ALL" | InstructorSession["status"];

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function statusClass(status: InstructorSession["status"]): string {
  switch (status) {
    case "LIVE":
      return "border-success/25 bg-success/10 text-success";
    case "CANCELLED":
      return "border-destructive/20 bg-destructive/5 text-destructive";
    case "ENDED":
      return "border-border bg-muted text-muted-foreground";
    default:
      return "border-primary/20 bg-primary/5 text-primary";
  }
}

function SessionCard({
  session,
  onTransition,
  onEdit,
  isTransitioning,
  isAdmin,
}: {
  session: InstructorSession;
  onTransition: (id: string, status: "LIVE" | "ENDED" | "CANCELLED") => void;
  onEdit: (session: InstructorSession) => void;
  isTransitioning: boolean;
  isAdmin: boolean;
}) {
  const cohorts = session.cohorts.map(({ cohort }) => cohort.name);

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
          <Video className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">{session.title}</h2>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusClass(session.status)}`}>
              {session.status.toLowerCase()}
            </span>
          </div>
          {session.description && (
            <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
              {session.description}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-3.5" aria-hidden />
              {formatDate(session.startsAt)}
            </span>
            <span>{session.provider.replaceAll("_", " ")}</span>
            <span>{session.deliveryMode.toLowerCase()}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {cohorts.map((name) => (
              <span key={name} className="rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground">
                {name}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
          {session.attendanceEnabled && (
            <Link
              href={`/${isAdmin ? "admin" : "instructor"}/sessions/${session.id}/attendance`}
              className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-xs font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              Attendance
            </Link>
          )}
          {session.status === "SCHEDULED" && (
            <button
              type="button"
              onClick={() => onEdit(session)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil className="size-3.5" aria-hidden /> Edit
            </button>
          )}
          {session.status === "SCHEDULED" && (
            <button
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition(session.id, "LIVE")}
              className="inline-flex h-8 items-center rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground outline-none hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Start session
            </button>
          )}
          {session.status === "LIVE" && (
            <button
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition(session.id, "ENDED")}
              className="inline-flex h-8 items-center rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground outline-none hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              End session
            </button>
          )}
          {(session.status === "SCHEDULED" || session.status === "LIVE") && (
            <button
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition(session.id, "CANCELLED")}
              className="inline-flex h-8 items-center rounded-lg border border-destructive/25 px-2.5 text-xs font-medium text-destructive outline-none hover:bg-destructive/5 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CreateSessionForm({
  cohorts,
  isAdmin,
  onClose,
}: {
  cohorts: Awaited<ReturnType<typeof fetchInstructorCohorts>>;
  isAdmin: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: createInstructorSession,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["instructor-sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["instructor-dashboard"] }),
      ]);
      onClose();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const cohortIds = form.getAll("cohortIds").map(String);
    const startsAt = String(form.get("startsAt") ?? "");
    const endsAt = String(form.get("endsAt") ?? "");

    if (cohortIds.length === 0) {
      setFormError("Select at least one cohort for this session.");
      return;
    }
    if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)) {
      setFormError("The end date and time must be after the start date and time.");
      return;
    }

    const input: CreateInstructorSessionInput = {
      title: String(form.get("title") ?? "").trim(),
      description: String(form.get("description") ?? "").trim() || undefined,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      provider: String(form.get("provider") ?? "GOOGLE_MEET") as CreateInstructorSessionInput["provider"],
      joinUrl: String(form.get("joinUrl") ?? "").trim(),
      cohortIds,
      listedPublicly: isAdmin && form.get("listedPublicly") === "on",
    };
    create.mutate(input);
  }

  return (
    <Panel title="Schedule a live session">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Session title
            <input name="title" required maxLength={200} placeholder="e.g. Financial reporting — revision class" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Meeting provider
            <select name="provider" defaultValue="GOOGLE_MEET" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="GOOGLE_MEET">Google Meet</option>
              <option value="ZOOM">Zoom</option>
              <option value="MICROSOFT_TEAMS">Microsoft Teams</option>
              <option value="JITSI">Jitsi</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Starts
            <input name="startsAt" type="datetime-local" required className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Ends
            <input name="endsAt" type="datetime-local" required className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
        </div>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Meeting URL
          <input name="joinUrl" type="url" required maxLength={2000} placeholder="https://…" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Description <span className="font-normal text-muted-foreground">(optional)</span>
          <textarea name="description" rows={3} maxLength={5000} className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium text-foreground">Cohorts</legend>
          <p className="text-xs text-muted-foreground">
            {isAdmin
              ? "Choose every cohort that should receive this session."
              : "Only cohorts currently assigned to you are listed."}
          </p>
          {cohorts.length ? (
            <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
              {cohorts.map((cohort) => (
                <label key={cohort.id} className="flex min-w-0 items-start gap-2 text-sm">
                  <input type="checkbox" name="cohortIds" value={cohort.id} className="mt-0.5 size-4 rounded border-input accent-primary" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{cohort.name}</span>
                    <span className="block text-xs text-muted-foreground">{cohort.status.toLowerCase()} · {cohort._count.members} learners</span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
              No manageable cohorts are available.
            </p>
          )}
        </fieldset>
        {isAdmin && (
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input name="listedPublicly" type="checkbox" className="mt-0.5 size-4 accent-primary" />
            <span>
              <span className="block font-medium">List in public discovery</span>
              <span className="block text-xs text-muted-foreground">Make this session visible in public session discovery.</span>
            </span>
          </label>
        )}
        {(formError || create.isError) && (
          <p role="alert" className="text-sm text-destructive">
            {formError ?? (create.error instanceof Error ? create.error.message : "Could not create the session.")}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
            Close
          </button>
          <button type="submit" disabled={create.isPending || cohorts.length === 0} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring">
            {create.isPending ? "Scheduling…" : "Schedule session"}
          </button>
        </div>
      </form>
    </Panel>
  );
}


function toLocalDateTimeInput(value: string): string {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function EditSessionForm({
  session,
  onClose,
}: {
  session: InstructorSession;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const update = useMutation({
    mutationFn: (input: {
      title: string;
      description?: string | null;
      startsAt: string;
      endsAt: string;
      joinUrl?: string | null;
    }) => updateInstructorSession(session.id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["instructor-sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["instructor-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["instructor-session", session.id] }),
      ]);
      onClose();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const startsAt = String(form.get("startsAt") ?? "");
    const endsAt = String(form.get("endsAt") ?? "");
    const joinUrl = String(form.get("joinUrl") ?? "").trim();

    if (title.length < 2) {
      setFormError("Enter a session title with at least two characters.");
      return;
    }
    if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)) {
      setFormError("The end date and time must be after the start date and time.");
      return;
    }
    if (joinUrl) {
      try {
        const parsedUrl = new URL(joinUrl);
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
          throw new Error("Unsupported URL protocol");
        }
      } catch {
        setFormError("Enter a valid HTTP or HTTPS meeting URL.");
        return;
      }
    }

    update.mutate({
      title,
      description: description || null,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      joinUrl: joinUrl || null,
    });
  }

  return (
    <Panel title={"Edit session — " + session.title}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-medium text-foreground">Session title
          <input name="title" required minLength={2} maxLength={200} defaultValue={session.title} className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="grid gap-1.5 text-xs font-medium text-foreground">Meeting URL
          <input name="joinUrl" type="url" defaultValue={session.joinUrl ?? ""} placeholder="https://…" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="grid gap-1.5 text-xs font-medium text-foreground">Starts
          <input name="startsAt" type="datetime-local" required defaultValue={toLocalDateTimeInput(session.startsAt)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="grid gap-1.5 text-xs font-medium text-foreground">Ends
          <input name="endsAt" type="datetime-local" required defaultValue={toLocalDateTimeInput(session.endsAt)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="grid gap-1.5 text-xs font-medium text-foreground sm:col-span-2">Description
          <textarea name="description" rows={3} maxLength={5000} defaultValue={session.description ?? ""} className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <p className="text-xs text-muted-foreground sm:col-span-2">Cohort assignments and meeting provider are not editable after session creation.</p>
        {(formError || update.isError) && <p role="alert" className="text-sm text-destructive sm:col-span-2">{formError ?? (update.error instanceof Error ? update.error.message : "Could not update the session.")}</p>}
        <div className="flex justify-end gap-2 border-t border-border pt-3 sm:col-span-2">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-border px-3 text-sm font-medium">Cancel</button>
          <button type="submit" disabled={update.isPending} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{update.isPending ? "Saving…" : "Save changes"}</button>
        </div>
      </form>
    </Panel>
  );
}

export function InstructorSessionsPage() {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const [filter, setFilter] = useState<SessionStatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editingSession, setEditingSession] = useState<InstructorSession | null>(null);
  const queryClient = useQueryClient();

  const sessions = useQuery({
    queryKey: ["instructor-sessions", filter, page],
    queryFn: () => fetchInstructorSessions({
      page,
      limit: 20,
      ...(filter === "ALL" ? {} : { status: filter }),
    }),
    staleTime: 30_000,
  });
  const cohorts = useQuery({
    queryKey: ["instructor-cohorts"],
    queryFn: fetchInstructorCohorts,
    staleTime: 60_000,
  });
  const transition = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "LIVE" | "ENDED" | "CANCELLED" }) =>
      transitionInstructorSession(id, status),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["instructor-sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["instructor-dashboard"] }),
      ]);
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow={isAdmin ? "Teaching operations · All cohorts" : "Teaching operations"}
          title="Live sessions"
          description={
            isAdmin
              ? "Schedule and manage live teaching across every cohort."
              : "Schedule and manage sessions for cohorts assigned to you."
          }
          actions={
            <button
              type="button"
              onClick={() => setShowCreate((open) => !open)}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-4" aria-hidden />
              Schedule session
            </button>
          }
        />
      </Reveal>

      {isAdmin && (
        <Reveal i={1}>
          <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
            <p className="text-muted-foreground">
              Administrator access is organisation-wide in this workspace. Cohort and session permissions are still validated by the API.
            </p>
          </div>
        </Reveal>
      )}

      {editingSession && <Reveal i={2}><EditSessionForm session={editingSession} onClose={() => setEditingSession(null)} /></Reveal>}

      {showCreate && (
        <Reveal i={2}>
          {cohorts.isPending ? (
            <Panel title="Schedule a live session">
              <p className="text-sm text-muted-foreground">Loading manageable cohorts…</p>
            </Panel>
          ) : cohorts.isError ? (
            <Panel title="Schedule a live session">
              <p role="alert" className="text-sm text-destructive">
                {cohorts.error instanceof Error ? cohorts.error.message : "Could not load cohorts."}
              </p>
              <button type="button" onClick={() => void cohorts.refetch()} className="mt-3 text-sm font-medium text-primary hover:underline">Retry</button>
            </Panel>
          ) : (
            <CreateSessionForm cohorts={cohorts.data ?? []} isAdmin={isAdmin} onClose={() => setShowCreate(false)} />
          )}
        </Reveal>
      )}

      <Reveal i={3}>
        <Panel
          title="Session schedule"
          action={
            <select
              aria-label="Filter sessions by status"
              value={filter}
              onChange={(event) => { setFilter(event.target.value as SessionStatusFilter); setPage(1); }}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="LIVE">Live</option>
              <option value="ENDED">Ended</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          }
        >
          {sessions.isPending ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading sessions">
              {[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl bg-secondary" />)}
            </div>
          ) : sessions.isError ? (
            <div className="flex flex-wrap items-center gap-3 py-6">
              <CircleAlert className="size-4 text-destructive" aria-hidden />
              <p className="flex-1 text-sm text-muted-foreground">
                {sessions.error instanceof Error ? sessions.error.message : "Could not load sessions."}
              </p>
              <button type="button" onClick={() => void sessions.refetch()} className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                <RefreshCw className="size-3.5" aria-hidden /> Retry
              </button>
            </div>
          ) : sessions.data?.data.length ? (
            <div className="space-y-3">
              {sessions.data.data.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onTransition={(id, status) => transition.mutate({ id, status })}
                  onEdit={setEditingSession}
                  isTransitioning={transition.isPending}
                  isAdmin={isAdmin}
                />
              ))}
            </div>
          ) : (
            <div className="grid place-items-center py-10 text-center">
              <CalendarClock className="size-5 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm font-medium text-foreground">No sessions found</p>
              <p className="mt-1 text-xs text-muted-foreground">Change the status filter or schedule a new session.</p>
            </div>
          )}
          {sessions.data?.meta && sessions.data.meta.totalPages > 1 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">Page {sessions.data.meta.page} of {sessions.data.meta.totalPages} · {sessions.data.meta.total} sessions</p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1 || sessions.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))} className="h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">Previous</button>
                <button type="button" disabled={page >= sessions.data.meta.totalPages || sessions.isFetching} onClick={() => setPage((value) => value + 1)} className="h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">Next</button>
              </div>
            </div>
          ) : null}
          {transition.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {transition.error instanceof Error ? transition.error.message : "Could not update the session."}
            </p>
          )}
        </Panel>
      </Reveal>
    </div>
  );
}
