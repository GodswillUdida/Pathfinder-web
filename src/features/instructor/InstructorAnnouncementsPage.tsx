"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  BellRing,
  CircleAlert,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  createInstructorAnnouncement,
  fetchInstructorAnnouncementsPage,
  fetchInstructorCohorts,
  transitionInstructorAnnouncement,
  type CreateInstructorAnnouncementInput,
  type InstructorAnnouncement,
} from "./api";

type AnnouncementFilter = "ALL" | InstructorAnnouncement["status"];

function AnnouncementCard({
  announcement,
  onAction,
  busy,
}: {
  announcement: InstructorAnnouncement;
  onAction: (id: string, action: "publish" | "unpublish" | "archive") => void;
  busy: boolean;
}) {
  const statusTone =
    announcement.status === "PUBLISHED"
      ? "border-success/25 bg-success/10 text-success"
      : announcement.status === "FAILED"
        ? "border-destructive/20 bg-destructive/5 text-destructive"
        : "border-border bg-muted text-muted-foreground";
  const audience = announcement.audience === "ALL_STUDENTS"
    ? "All students"
    : `${announcement.targets.length} target(s)`;

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
          <Megaphone className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">{announcement.title}</h2>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusTone}`}>
              {announcement.status.toLowerCase()}
            </span>
            {announcement.isPinned && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                <Pin className="size-3" aria-hidden /> Pinned
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-5 text-muted-foreground">
            {announcement.body}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>{audience}</span>
            <span>{announcement.status === "PUBLISHED" ? `${announcement.recipientCount} recipients` : "Not published"}</span>
            <time dateTime={announcement.createdAt}>
              Created {new Date(announcement.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}
            </time>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
          {(announcement.status === "DRAFT" || announcement.status === "FAILED") && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction(announcement.id, "publish")}
              className="h-8 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Publish
            </button>
          )}
          {(announcement.status === "PUBLISHED" || announcement.status === "SCHEDULED") && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction(announcement.id, "unpublish")}
              className="h-8 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Unpublish
            </button>
          )}
          {announcement.status !== "CANCELLED" && announcement.status !== "PUBLISHING" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction(announcement.id, "archive")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Archive className="size-3.5" aria-hidden /> Archive
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CreateAnnouncementForm({
  isAdmin,
  onClose,
}: {
  isAdmin: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const cohorts = useQuery({
    queryKey: ["instructor-cohorts"],
    queryFn: fetchInstructorCohorts,
    staleTime: 60_000,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: createInstructorAnnouncement,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["instructor-announcements"] });
      onClose();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const audience = (isAdmin ? String(form.get("audience")) : "TARGETED") as CreateInstructorAnnouncementInput["audience"];
    const cohortIds = form.getAll("cohortIds").map(String);

    if (audience === "TARGETED" && cohortIds.length === 0) {
      setFormError("Select at least one cohort for a targeted announcement.");
      return;
    }

    const input: CreateInstructorAnnouncementInput = {
      title: String(form.get("title") ?? "").trim(),
      body: String(form.get("body") ?? "").trim(),
      audience,
      ...(audience === "TARGETED" ? { cohortIds } : {}),
      sendEmail: false,
      isPinned: form.get("isPinned") === "on",
      publish: false,
    };
    create.mutate(input);
  }

  return (
    <Panel title="Create announcement">
      {cohorts.isPending ? (
        <p className="text-sm text-muted-foreground">Loading manageable cohorts…</p>
      ) : cohorts.isError ? (
        <div>
          <p role="alert" className="text-sm text-destructive">
            {cohorts.error instanceof Error ? cohorts.error.message : "Could not load cohorts."}
          </p>
          <button type="button" onClick={() => void cohorts.refetch()} className="mt-2 text-sm font-semibold text-primary hover:underline">Retry</button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Announcement title
            <input name="title" required maxLength={200} placeholder="A clear, specific title" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Message
            <textarea name="body" required minLength={1} maxLength={50000} rows={5} placeholder="Write the announcement for learners…" className="rounded-lg border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          {isAdmin && (
            <label className="grid gap-1.5 text-sm font-medium text-foreground">
              Audience
              <select name="audience" defaultValue="TARGETED" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="TARGETED">Selected cohorts</option>
                <option value="ALL_STUDENTS">All active students</option>
              </select>
            </label>
          )}
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium text-foreground">Target cohorts</legend>
            <p className="text-xs text-muted-foreground">
              {isAdmin ? "For targeted announcements, choose one or more cohorts." : "Instructors can publish only to cohorts assigned to them."}
            </p>
            <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
              {cohorts.data?.map((cohort) => (
                <label key={cohort.id} className="flex min-w-0 items-start gap-2 text-sm">
                  <input type="checkbox" name="cohortIds" value={cohort.id} className="mt-0.5 size-4 rounded border-input accent-primary" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{cohort.name}</span>
                    <span className="block text-xs text-muted-foreground">{cohort.status.toLowerCase()}</span>
                  </span>
                </label>
              ))}
              {!cohorts.data?.length && (
                <p className="text-sm text-muted-foreground">No manageable cohorts available.</p>
              )}
            </div>
          </fieldset>
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input name="isPinned" type="checkbox" className="mt-0.5 size-4 accent-primary" />
            <span>
              <span className="block font-medium">Pin announcement</span>
              <span className="block text-xs text-muted-foreground">Keep it prominent in the target community.</span>
            </span>
          </label>
          <p className="text-xs text-muted-foreground">
            Announcements create in-app notifications when published. Email delivery is not enabled.
          </p>
          {(formError || create.isError) && (
            <p role="alert" className="text-sm text-destructive">
              {formError ?? (create.error instanceof Error ? create.error.message : "Could not create announcement.")}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Close</button>
            <button type="submit" disabled={create.isPending} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring">
              {create.isPending ? "Saving…" : "Save draft"}
            </button>
          </div>
        </form>
      )}
    </Panel>
  );
}

export function InstructorAnnouncementsPage() {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const [filter, setFilter] = useState<AnnouncementFilter>("ALL");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const queryClient = useQueryClient();

  const announcements = useQuery({
    queryKey: ["instructor-announcements", filter, page],
    queryFn: () => fetchInstructorAnnouncementsPage({
      page,
      limit: 20,
      ...(filter === "ALL" ? {} : { status: filter }),
    }),
    staleTime: 30_000,
  });
  const action = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "publish" | "unpublish" | "archive" }) =>
      transitionInstructorAnnouncement(id, action),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["instructor-announcements"] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow={isAdmin ? "Teaching operations · All cohorts" : "Teaching operations"}
          title="Announcements"
          description={
            isAdmin
              ? "Create and publish updates for selected cohorts or all active students."
              : "Keep learners in your assigned cohorts informed with timely updates."
          }
          actions={
            <button
              type="button"
              onClick={() => setShowCreate((open) => !open)}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-4" aria-hidden /> New announcement
            </button>
          }
        />
      </Reveal>

      {isAdmin && (
        <Reveal i={1}>
          <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
            <p className="text-muted-foreground">
              Administrator access covers all cohorts. Global announcements reach active students; targeted announcements notify selected cohort members.
            </p>
          </div>
        </Reveal>
      )}

      {showCreate && (
        <Reveal i={2}>
          <CreateAnnouncementForm isAdmin={isAdmin} onClose={() => setShowCreate(false)} />
        </Reveal>
      )}

      <Reveal i={3}>
        <Panel
          title="Published and draft announcements"
          action={
            <select
              aria-label="Filter announcements by status"
              value={filter}
              onChange={(event) => { setFilter(event.target.value as AnnouncementFilter); setPage(1); }}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="PUBLISHING">Publishing</option>
              <option value="PUBLISHED">Published</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Archived</option>
            </select>
          }
        >
          {announcements.isPending ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading announcements">
              {[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-xl bg-secondary" />)}
            </div>
          ) : announcements.isError ? (
            <div className="flex flex-wrap items-center gap-3 py-5">
              <CircleAlert className="size-4 text-destructive" aria-hidden />
              <p role="alert" className="flex-1 text-sm text-destructive">
                {announcements.error instanceof Error ? announcements.error.message : "Could not load announcements."}
              </p>
              <button type="button" onClick={() => void announcements.refetch()} className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                <RefreshCw className="size-3.5" aria-hidden /> Retry
              </button>
            </div>
          ) : announcements.data?.data.length ? (
            <div className="space-y-3">
              {announcements.data.data.map((item) => (
                <AnnouncementCard
                  key={item.id}
                  announcement={item}
                  onAction={(id, nextAction) => action.mutate({ id, action: nextAction })}
                  busy={action.isPending}
                />
              ))}
            </div>
          ) : (
            <div className="grid place-items-center py-10 text-center">
              <BellRing className="size-5 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm font-semibold text-foreground">No announcements yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Create a draft to start communicating with learners.</p>
            </div>
          )}
          {announcements.data?.meta && announcements.data.meta.totalPages > 1 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">Page {announcements.data.meta.page} of {announcements.data.meta.totalPages} · {announcements.data.meta.total} announcements</p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1 || announcements.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))} className="h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">Previous</button>
                <button type="button" disabled={page >= announcements.data.meta.totalPages || announcements.isFetching} onClick={() => setPage((value) => value + 1)} className="h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">Next</button>
              </div>
            </div>
          ) : null}
          {action.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {action.error instanceof Error ? action.error.message : "The announcement action failed."}
            </p>
          )}
        </Panel>
      </Reveal>
    </div>
  );
}
