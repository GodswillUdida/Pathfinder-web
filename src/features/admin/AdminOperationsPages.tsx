"use client";

import { useEffect, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import { intakeApi } from "@/features/intake/api";
import type { ApplicantResponse } from "@/types/intake";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { ErrorMessage, EmptyState, Field, ActionButton, type ApiList } from "@/features/admin/ui";

function useDebouncedValue(value: string, delay = 250) {
  const [debouncedValue, setDebouncedValue] = useState(value.trim());

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value.trim()), delay);
    return () => window.clearTimeout(timeout);
  }, [value, delay]);

  return debouncedValue;
}

interface AdminProgram {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  image: string | null;
  createdAt: string;
}

export function AdminProgramsPage() {
  const client = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [statusFilter, setStatusFilter] = useState<AdminProgram["status"] | "">("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [slug, setSlug] = useState("");
  const [image, setImage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [restoreId, setRestoreId] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const resetForm = () => { setTitle(""); setDescription(""); setSlug(""); setImage(""); setEditingId(null); setError(""); setShowForm(false); };
  const programs = useQuery({
    queryKey: ["admin", "programs", search, statusFilter, offset],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "50", offset: String(offset) });
      if (search) params.set("q", search);
      if (statusFilter) params.set("status", statusFilter);
      const response = await apiClient.get<AdminProgram[]>("/programs?" + params.toString()) as ApiList<AdminProgram>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load programmes.");
      return { items: response.data, meta: response.meta };
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        ...(editingId ? { image: image.trim() || null } : image.trim() ? { image: image.trim() } : {}),
      };
      const response = editingId
        ? await apiClient.patch<AdminProgram>(`/programs/${encodeURIComponent(editingId)}`, payload)
        : await apiClient.post<AdminProgram>("/programs", { ...payload, status: "DRAFT" });
      if (!response.success) throw new Error(response.message ?? "Could not save programme.");
    },
    onSuccess: async () => {
      resetForm();
      await client.invalidateQueries({ queryKey: ["admin", "programs"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save programme."),
  });
  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "publish" | "archive" }) => {
      const response = await apiClient.post<AdminProgram>(`/programs/${encodeURIComponent(id)}/${action}`);
      if (!response.success) throw new Error(response.message ?? "Could not update programme.");
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin", "programs"] }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not update programme."),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient.delete<unknown>(`/programs/${encodeURIComponent(id)}`);
      if (!response.success) throw new Error(response.message ?? "Could not delete programme.");
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin", "programs"] }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not delete programme."),
  });
  const restore = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<AdminProgram>(`/programs/${encodeURIComponent(restoreId.trim())}/restore`);
      if (!response.success) throw new Error(response.message ?? "Could not restore programme.");
    },
    onSuccess: async () => { setRestoreId(""); setError(""); await client.invalidateQueries({ queryKey: ["admin", "programs"] }); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not restore programme."),
  });
  const edit = (program: AdminProgram) => {
    setEditingId(program.id);
    setTitle(program.title);
    setDescription(program.description);
    setSlug(program.slug);
    setImage(program.image ?? "");
    setError("");
    setShowForm(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal><PageHeader eyebrow="Catalogue" title="Programmes" description="Create, publish and maintain the organisation’s learning programmes." actions={
        <button type="button" onClick={() => { if (showForm) resetForm(); else setShowForm(true); }} className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring">
          {showForm ? "Close editor" : "New programme"}
        </button>
      } /></Reveal>
      {error ? <ErrorMessage message={error} /> : null}
      {showForm ? <Reveal i={1}>
        <Panel title={editingId ? "Edit programme" : "Create a programme"}>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setError(""); save.mutate(); }}>
            <Field label="Programme title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} placeholder="e.g. ICAN Professional" />
            <Field label="Slug (optional)" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="ican-professional" />
            <div className="md:col-span-2">
              <label className="grid gap-1.5 text-sm font-medium text-foreground">Description
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} required minLength={10} maxLength={5000} rows={3} className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
              </label>
            </div>
            <Field label="Image URL (optional)" value={image} onChange={(e) => setImage(e.target.value)} type="url" placeholder="https://" />
            <div className="flex items-end">
              <button type="submit" disabled={save.isPending} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{save.isPending ? "Saving…" : editingId ? "Save changes" : "Create draft"}</button>
              {editingId ? <ActionButton onClick={resetForm}>Cancel edit</ActionButton> : null}
            </div>
          </form>
        </Panel>
      </Reveal> : null}
      <Reveal i={2}>
        <details className="rounded-xl border border-border bg-card px-4 py-3">
          <summary className="cursor-pointer list-none text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">Restore a deleted programme</summary>
          <form className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); setError(""); restore.mutate(); }}>
            <div className="min-w-0 flex-1"><Field label="Deleted programme ID" value={restoreId} onChange={(e) => setRestoreId(e.target.value)} required placeholder="Programme UUID" /></div>
            <div className="flex items-end"><button type="submit" disabled={restore.isPending || !restoreId.trim()} className="inline-flex min-h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50">{restore.isPending ? "Restoring…" : "Restore programme"}</button></div>
          </form>
        </details>
      </Reveal>
      <Reveal i={3}>
        <Panel title="Programme catalogue" action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <input type="search" aria-label="Search programmes" value={searchInput} onChange={(event) => { setSearchInput(event.target.value); setOffset(0); }} placeholder="Search programmes" className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:w-48" />
            <select aria-label="Filter programmes by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as AdminProgram["status"] | ""); setOffset(0); }} className="h-9 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="">All statuses</option>
              {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((status) => <option key={status} value={status}>{status.toLowerCase()}</option>)}
            </select>
            <span className="text-xs text-muted-foreground sm:whitespace-nowrap">{programs.data?.meta?.total ?? "—"} total</span>
          </div>
        }>
          {programs.isPending ? <EmptyState>Loading programmes…</EmptyState> : programs.isError ? <ErrorMessage message={programs.error.message} /> : programs.data?.items.length ? (
            <div className="divide-y divide-border">
              {programs.data.items.map((program) => (
                <article key={program.id} className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground">{program.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{program.slug} · {program.status.toLowerCase()}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{program.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/programs/${program.id}`} className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted/50">Course order</Link>
                    <ActionButton onClick={() => edit(program)}>Edit</ActionButton>
                    {program.status === "DRAFT" ? <ActionButton disabled={transition.isPending} onClick={() => transition.mutate({ id: program.id, action: "publish" })}>Publish</ActionButton> : null}
                    {program.status === "PUBLISHED" ? <ActionButton disabled={transition.isPending} onClick={() => transition.mutate({ id: program.id, action: "archive" })}>Archive</ActionButton> : null}
                    
                    <ActionButton variant="danger" disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete programme “${program.title}”? This is a destructive administrative action.`)) remove.mutate(program.id); }}>Delete</ActionButton>
                  </div>
                </article>
              ))}
            </div>
          ) : <EmptyState>{search || statusFilter ? "No programmes match these filters." : "No programmes found."}</EmptyState>}
          {programs.data?.meta?.hasMore || offset > 0 ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"><p className="text-xs text-muted-foreground">Showing {offset + 1}–{offset + (programs.data?.items.length ?? 0)} of {programs.data?.meta?.total ?? "—"}</p><div className="flex gap-2"><ActionButton disabled={offset <= 0 || programs.isFetching} onClick={() => setOffset((value) => Math.max(0, value - 50))}>Previous</ActionButton><ActionButton disabled={!programs.data?.meta?.hasMore || programs.isFetching} onClick={() => setOffset((value) => value + 50)}>Next</ActionButton></div></div> : null}
        </Panel>
      </Reveal>
    </div>
  );
}

export function AdminApplicationsPage() {
  const client = useQueryClient();
  const [status, setStatus] = useState<ApplicantResponse["status"] | "">("");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const applicants = useQuery({
    queryKey: ["admin", "applications", status, search, page],
    queryFn: async () => {
      const response = await intakeApi.listApplicants({
        page,
        limit: 20,
        ...(status ? { status } : {}),
        ...(search ? { search } : {}),
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      if (!response.success) throw new Error(response.message ?? "Could not load applications.");
      return { items: response.data, pagination: response.meta?.pagination };
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, nextStatus }: { id: string; nextStatus: "REVIEWED" | "APPROVED" | "REJECTED" }) => {
      const response = await intakeApi.updateApplicantStatus(id, { status: nextStatus });
      if (!response.success) throw new Error(response.message ?? "Could not update application.");
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin", "applications"] }),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Admissions" title="Applications" description="Review applicant records and update their admission status." />
      <Panel title="Applicant register" action={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <input type="search" aria-label="Search applicants" maxLength={100} value={searchInput} onChange={(event) => { setSearchInput(event.target.value); setPage(1); }} placeholder="Search name, email or phone" className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:w-52" />
          <select aria-label="Filter applications by status" value={status} onChange={(event) => { setStatus(event.target.value as ApplicantResponse["status"] | ""); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <option value="">All statuses</option><option value="PENDING">Pending</option><option value="REVIEWED">Reviewed</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option>
          </select>
          <span className="text-xs text-muted-foreground sm:whitespace-nowrap">{applicants.data?.pagination?.total ?? "—"} total</span>
        </div>
      }>
        {applicants.isPending ? <EmptyState>Loading applications…</EmptyState> : applicants.isError ? <ErrorMessage message={applicants.error.message} /> : applicants.data?.items.length ? (
          <div className="divide-y divide-border">
            {applicants.data.items.map((applicant) => (
              <article key={applicant.id} className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground">{applicant.fullName}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{applicant.email} · {applicant.phone}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{applicant.program?.title ?? "Programme not linked"} · {new Date(applicant.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">{applicant.status.toLowerCase()}</span>
                  {applicant.status === "PENDING" ? <ActionButton disabled={update.isPending} onClick={() => update.mutate({ id: applicant.id, nextStatus: "REVIEWED" })}>Mark reviewed</ActionButton> : null}
                  {applicant.status !== "APPROVED" && applicant.status !== "REJECTED" ? <ActionButton disabled={update.isPending} onClick={() => update.mutate({ id: applicant.id, nextStatus: "APPROVED" })}>Approve</ActionButton> : null}
                  {applicant.status !== "APPROVED" && applicant.status !== "REJECTED" ? <ActionButton variant="danger" disabled={update.isPending} onClick={() => update.mutate({ id: applicant.id, nextStatus: "REJECTED" })}>Reject</ActionButton> : null}
                </div>
              </article>
            ))}
          </div>
        ) : <EmptyState>{search || status ? "No applications match these filters." : "No applications have been submitted."}</EmptyState>}
        {applicants.data?.pagination && applicants.data.pagination.pages > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">Page {applicants.data.pagination.page} of {applicants.data.pagination.pages} · {applicants.data.pagination.total} applications</p>
            <div className="flex gap-2">
              <ActionButton disabled={page <= 1 || applicants.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</ActionButton>
              <ActionButton disabled={page >= applicants.data.pagination.pages || applicants.isFetching} onClick={() => setPage((value) => value + 1)}>Next</ActionButton>
            </div>
          </div>
        ) : null}
        {update.isError ? <div className="mt-3"><ErrorMessage message={update.error.message} /></div> : null}
      </Panel>
    </div>
  );
}

interface AdminAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: string;
  status: string;
  isPinned: boolean;
  createdAt: string;
}

export function AdminAnnouncementsPage() {
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<"ALL_STUDENTS" | "TARGETED">("ALL_STUDENTS");
  const [cohortId, setCohortId] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  const announcements = useQuery({
    queryKey: ["admin", "announcements", pageNumber, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(pageNumber), limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      const response = await apiClient.get<AdminAnnouncement[]>("/admin/announcements?" + params.toString()) as ApiList<AdminAnnouncement>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load announcements.");
      return { items: response.data, meta: response.meta };
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<AdminAnnouncement>("/admin/announcements", {
        title: title.trim(),
        body: body.trim(),
        audience,
        ...(audience === "TARGETED" ? { cohortIds: [cohortId.trim()] } : {}),
        sendEmail: false,
        publish: true,
      });
      if (!response.success) throw new Error(response.message ?? "Could not publish announcement.");
    },
    onSuccess: async () => {
      setTitle(""); setBody(""); setCohortId(""); setError("");
      await client.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not publish announcement."),
  });
  const action = useMutation({
    mutationFn: async ({ id, operation }: { id: string; operation: "publish" | "unpublish" | "archive" }) => {
      const response = await apiClient.post<AdminAnnouncement>(`/admin/announcements/${encodeURIComponent(id)}/${operation}`);
      if (!response.success) throw new Error(response.message ?? "Could not update announcement.");
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin", "announcements"] }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not update announcement."),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Teaching operations" title="Announcements" description="Publish in-app updates to all learners or target a cohort. Email delivery is not enabled by the backend." />
      <Panel title="Publish an announcement">
        <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); setError(""); create.mutate(); }}>
          <Field label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
          <label className="grid gap-1.5 text-sm font-medium text-foreground">Message
            <textarea value={body} onChange={(e) => setBody(e.target.value)} required maxLength={50000} rows={4} className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <label className="grid max-w-sm gap-1.5 text-sm font-medium text-foreground">Audience
            <select value={audience} onChange={(e) => setAudience(e.target.value as "ALL_STUDENTS" | "TARGETED")} className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal">
              <option value="ALL_STUDENTS">All students</option><option value="TARGETED">One cohort</option>
            </select>
          </label>
          {audience === "TARGETED" ? <Field label="Cohort ID" value={cohortId} onChange={(e) => setCohortId(e.target.value)} required placeholder="UUID of target cohort" /> : null}
          <div><button type="submit" disabled={create.isPending || (audience === "TARGETED" && !cohortId.trim())} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{create.isPending ? "Publishing…" : "Publish now"}</button></div>
        </form>
        {error ? <div className="mt-3"><ErrorMessage message={error} /></div> : null}
      </Panel>
      <Panel title="Recent announcements" action={
        <div className="flex items-center gap-2">
          <select aria-label="Filter announcements by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPageNumber(1); }} className="h-9 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <option value="">All statuses</option>
            {(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const).map((status) => <option key={status} value={status}>{status.toLowerCase()}</option>)}
          </select>
          <span className="text-xs text-muted-foreground">{announcements.data?.meta?.total ?? "—"} total</span>
        </div>
      }>
        {announcements.isPending ? <EmptyState>Loading announcements…</EmptyState> : announcements.isError ? <ErrorMessage message={announcements.error.message} /> : announcements.data?.items.length ? (
          <div className="divide-y divide-border">
            {announcements.data.items.map((item) => (
              <article key={item.id} className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.audience.replaceAll("_", " ").toLowerCase()} · {item.status.toLowerCase()}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.status !== "PUBLISHED" ? <ActionButton disabled={action.isPending} onClick={() => action.mutate({ id: item.id, operation: "publish" })}>Publish</ActionButton> : <ActionButton disabled={action.isPending} onClick={() => action.mutate({ id: item.id, operation: "unpublish" })}>Unpublish</ActionButton>}
                  <ActionButton disabled={action.isPending} variant="danger" onClick={() => action.mutate({ id: item.id, operation: "archive" })}>Archive</ActionButton>
                </div>
              </article>
            ))}
          </div>
        ) : <EmptyState>{statusFilter ? "No announcements match this status." : "No announcements have been created."}</EmptyState>}
        {announcements.data?.meta?.pages && announcements.data.meta.pages > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">Page {announcements.data.meta.page ?? pageNumber} of {announcements.data.meta.pages} · {announcements.data.meta.total ?? 0} announcements</p>
            <div className="flex gap-2">
              <ActionButton disabled={pageNumber <= 1 || announcements.isFetching} onClick={() => setPageNumber((value) => Math.max(1, value - 1))}>Previous</ActionButton>
              <ActionButton disabled={pageNumber >= announcements.data.meta.pages || announcements.isFetching} onClick={() => setPageNumber((value) => value + 1)}>Next</ActionButton>
            </div>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}

interface AdminUserOption {
  id: string;
  name: string | null;
  email: string;
}

interface AdminUsersResponse {
  success: boolean;
  users?: AdminUserOption[];
  message?: string;
}

export function AdminEnrollmentsPage() {
  const [operation, setOperation] = useState<"grant" | "suspend" | "restore" | "revoke">("grant");
  const [userId, setUserId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [reason, setReason] = useState("");
  const [accessMode, setAccessMode] = useState<"lifetime" | "days">("lifetime");
  const [days, setDays] = useState("365");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const userOptions = useQuery({
    queryKey: ["admin", "enrollment-user-options"],
    queryFn: async () => {
      const response = await apiClient.get<unknown>("/auth/users?page=1&pageSize=100") as AdminUsersResponse;
      if (!response.success || !response.users) throw new Error(response.message ?? "Could not load users.");
      return response.users;
    },
  });
  const courseOptions = useQuery({
    queryKey: ["admin", "enrollment-course-options"],
    queryFn: async () => {
      const response = await apiClient.get<AdminCourse[]>("/courses?page=1&limit=50") as ApiList<AdminCourse>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load courses.");
      return response.data;
    },
  });
  const mutation = useMutation({
    mutationFn: async () => {
      const payload = operation === "grant"
        ? { userId: userId.trim(), courseId: courseId.trim(), reason: reason.trim(), access: accessMode === "lifetime" ? { mode: "lifetime" } : { mode: "days", days: Number(days) } }
        : operation === "restore"
          ? { userId: userId.trim(), courseId: courseId.trim(), restoreReason: reason.trim() }
          : { userId: userId.trim(), courseId: courseId.trim(), reason: reason.trim() };
      const endpoint = operation === "grant" ? "/admin/enrollments/grants" : `/admin/enrollments/${operation}`;
      const response = await apiClient.post<unknown>(endpoint, payload, operation === "grant" ? { headers: { "idempotency-key": crypto.randomUUID() } } : undefined);
      if (!response.success) throw new Error(response.message ?? "Enrollment operation failed.");
      return response.message ?? "Enrollment operation completed.";
    },
    onSuccess: (result) => { setMessage(result); setError(""); },
    onError: (e) => { setError(e instanceof Error ? e.message : "Enrollment operation failed."); setMessage(""); },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader eyebrow="Learner access" title="Enrollment operations" description="Grant, suspend, restore or revoke a learner’s course access. The backend requires a reason for access changes." />
      <Panel title="Manage course access">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setMessage(""); setError(""); mutation.mutate(); }}>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">Operation
            <select value={operation} onChange={(e) => setOperation(e.target.value as typeof operation)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal">
              <option value="grant">Grant access</option><option value="suspend">Suspend access</option><option value="restore">Restore access</option><option value="revoke">Revoke access</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">Learner account<select value={userId} onChange={(e) => setUserId(e.target.value)} required className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="">Select an account</option>{(userOptions.data ?? []).map((user) => <option key={user.id} value={user.id}>{user.name ?? "Unnamed account"} · {user.email}</option>)}</select>{userOptions.isError ? <span className="text-xs text-destructive">{userOptions.error.message}</span> : null}</label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">Course<select value={courseId} onChange={(e) => setCourseId(e.target.value)} required className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal"><option value="">Select a course</option>{(courseOptions.data ?? []).map((course) => <option key={course.id} value={course.id}>{course.title} · {course.code ?? "No code"}</option>)}</select>{courseOptions.isError ? <span className="text-xs text-destructive">{courseOptions.error.message}</span> : null}</label>
          {operation === "grant" ? (
            <>
              <label className="grid gap-1.5 text-sm font-medium text-foreground">Access duration
                <select value={accessMode} onChange={(e) => setAccessMode(e.target.value as typeof accessMode)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal">
                  <option value="lifetime">Lifetime</option><option value="days">Number of days</option>
                </select>
              </label>
              {accessMode === "days" ? <Field label="Days (1–3650)" type="number" min={1} max={3650} value={days} onChange={(e) => setDays(e.target.value)} required /> : null}
            </>
          ) : null}
          <div className="sm:col-span-2">
            <label className="grid gap-1.5 text-sm font-medium text-foreground">{operation === "restore" ? "Restore reason (optional)" : "Reason"}
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} required={operation !== "restore"} minLength={operation === "restore" ? undefined : 3} maxLength={500} rows={3} className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
          </div>
          <div className="sm:col-span-2"><button type="submit" disabled={mutation.isPending || !userId.trim() || !courseId.trim()} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{mutation.isPending ? "Processing…" : "Run operation"}</button></div>
        </form>
        {message ? <p role="status" className="mt-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">{message}</p> : null}
        {error ? <div className="mt-3"><ErrorMessage message={error} /></div> : null}
      </Panel>
      <p className="text-xs leading-5 text-muted-foreground">This backend currently exposes enrollment grant and lifecycle actions, but no organisation-wide enrollment listing endpoint. The form therefore requires the learner and course IDs.</p>
    </div>
  );
}

export function AdminCertificatesPage() {
  const [enrollmentId, setEnrollmentId] = useState("");
  const [issued, setIssued] = useState<{ url?: string; verification?: string } | null>(null);
  const [error, setError] = useState("");
  const issue = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<{ url?: string; verification?: string }>("/certificate/issue", { enrollmentId: enrollmentId.trim() });
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not issue certificate.");
      return response.data;
    },
    onSuccess: (result) => { setIssued(result); setError(""); },
    onError: (e) => { setIssued(null); setError(e instanceof Error ? e.message : "Could not issue certificate."); },
  });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader eyebrow="Learner records" title="Issue a certificate" description="Issue a certificate for an eligible enrollment. The backend validates issuance eligibility." />
      <Panel title="Certificate issuance">
        <form className="grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={(event) => { event.preventDefault(); setIssued(null); setError(""); issue.mutate(); }}>
          <Field label="Enrollment ID" value={enrollmentId} onChange={(e) => setEnrollmentId(e.target.value)} required placeholder="Enrollment UUID" />
          <div className="flex items-end"><button type="submit" disabled={issue.isPending || !enrollmentId.trim()} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{issue.isPending ? "Issuing…" : "Issue certificate"}</button></div>
        </form>
        {error ? <div className="mt-3"><ErrorMessage message={error} /></div> : null}
        {issued ? <div role="status" className="mt-4 rounded-lg border border-border bg-muted/40 p-3 text-sm"><p className="font-semibold text-foreground">Certificate issued</p>{issued.url ? <p className="mt-1"><a href={issued.url} target="_blank" rel="noreferrer" className="text-primary underline">Open certificate</a></p> : null}{issued.verification ? <p className="mt-1 text-xs text-muted-foreground">Verification: {issued.verification}</p> : null}</div> : null}
      </Panel>
    </div>
  );
}


interface AdminCohort {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  centre: string | null;
  status: "DRAFT" | "UPCOMING" | "ACTIVE" | "COMPLETED" | "ARCHIVED" | "CANCELLED";
  startsAt: string | null;
  endsAt: string | null;
  capacity: number | null;
  _count?: { members: number; courses: number };
}

export function AdminCohortsPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [centre, setCentre] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [capacity, setCapacity] = useState("");
  const [error, setError] = useState("");

  const cohorts = useQuery({
    queryKey: ["admin", "cohorts", search, statusFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      const response = await apiClient.get<AdminCohort[]>("/admin/cohorts?" + params.toString()) as ApiList<AdminCohort>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load cohorts.");
      return { items: response.data, meta: response.meta };
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        description: description.trim() || null,
        centre: centre.trim() || null,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
        capacity: capacity ? Number(capacity) : null,
      };
      const response = editingId
        ? await apiClient.patch<AdminCohort>(`/admin/cohorts/${editingId}`, payload)
        : await apiClient.post<AdminCohort>("/admin/cohorts", payload);
      if (!response.success) throw new Error(response.message ?? "Could not save cohort.");
    },
    onSuccess: async () => {
      setEditingId(null); setName(""); setSlug(""); setDescription(""); setCentre(""); setStartsAt(""); setEndsAt(""); setCapacity(""); setError("");
      await client.invalidateQueries({ queryKey: ["admin", "cohorts"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save cohort."),
  });

  const transition = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AdminCohort["status"] }) => {
      const response = await apiClient.post<AdminCohort>(`/admin/cohorts/${id}/transition`, { status });
      if (!response.success) throw new Error(response.message ?? "Could not change cohort status.");
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin", "cohorts"] }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not change cohort status."),
  });

  const deleteCohort = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient.delete<{ deleted: boolean }>("/admin/cohorts/" + encodeURIComponent(id));
      if (!response.success) throw new Error(response.message ?? "Could not delete cohort.");
    },
    onSuccess: async () => { setError(""); await client.invalidateQueries({ queryKey: ["admin", "cohorts"] }); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not delete cohort."),
  });

  function edit(cohort: AdminCohort) {
    setEditingId(cohort.id);
    setName(cohort.name);
    setSlug(cohort.slug);
    setDescription(cohort.description ?? "");
    setCentre(cohort.centre ?? "");
    setStartsAt(cohort.startsAt ? cohort.startsAt.slice(0, 16) : "");
    setEndsAt(cohort.endsAt ? cohort.endsAt.slice(0, 16) : "");
    setCapacity(cohort.capacity ? String(cohort.capacity) : "");
    setError("");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Learning operations" title="Cohorts" description="Create and maintain cohorts, manage lifecycle status, and inspect their memberships." />
      <Panel title={editingId ? "Edit cohort" : "Create cohort"}>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setError(""); save.mutate(); }}>
          <Field label="Cohort name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
          <Field label="Slug (optional)" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="cohort-slug" />
          <Field label="Centre / location" value={centre} onChange={(e) => setCentre(e.target.value)} />
          <Field label="Capacity (optional)" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          <Field label="Starts at" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          <Field label="Ends at" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          <div className="sm:col-span-2">
            <label className="grid gap-1.5 text-sm font-medium text-foreground">Description
              <textarea rows={3} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" disabled={save.isPending || !name.trim()} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{save.isPending ? "Saving…" : editingId ? "Save changes" : "Create draft cohort"}</button>
            {editingId ? <ActionButton onClick={() => { setEditingId(null); setName(""); setSlug(""); setDescription(""); setCentre(""); setStartsAt(""); setEndsAt(""); setCapacity(""); }}>Cancel edit</ActionButton> : null}
          </div>
        </form>
        {error ? <div className="mt-3"><ErrorMessage message={error} /></div> : null}
      </Panel>

      <Panel title="Cohort register" action={<div className="flex flex-wrap gap-2"><input aria-label="Search cohorts" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name or centre" className="h-9 w-48 rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" /><select aria-label="Filter cohorts by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-input bg-background px-2 text-xs"><option value="">All statuses</option>{["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "ARCHIVED", "CANCELLED"].map((value) => <option key={value} value={value}>{value.toLowerCase()}</option>)}</select></div>}>
        {cohorts.isPending ? <EmptyState>Loading cohorts…</EmptyState> : cohorts.isError ? <ErrorMessage message={cohorts.error.message} /> : cohorts.data?.items.length ? (
          <div className="divide-y divide-border">
            {cohorts.data.items.map((cohort) => (
              <article key={cohort.id} className="flex flex-col gap-3 py-4 first:pt-1 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground">{cohort.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{cohort.slug} · {cohort.status.toLowerCase()} · {cohort.centre ?? "No centre set"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{cohort._count?.members ?? 0} members · {cohort._count?.courses ?? 0} courses{cohort.capacity ? ` · Capacity ${cohort.capacity}` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/admin/cohorts/${cohort.id}`} className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted/50">Details</Link>
                  <ActionButton onClick={() => edit(cohort)}>Edit</ActionButton>
                  {(() => { const allowed: Record<AdminCohort["status"], AdminCohort["status"][]> = { DRAFT: ["UPCOMING", "CANCELLED"], UPCOMING: ["DRAFT", "ACTIVE", "CANCELLED"], ACTIVE: ["COMPLETED", "CANCELLED", "ARCHIVED"], COMPLETED: ["ARCHIVED"], CANCELLED: ["ARCHIVED"], ARCHIVED: [] }; return allowed[cohort.status].length ? <select aria-label={"Change " + cohort.name + " status"} value="" onChange={(e) => { if (e.target.value) transition.mutate({ id: cohort.id, status: e.target.value as AdminCohort["status"] }); }} disabled={transition.isPending} className="h-9 rounded-lg border border-input bg-background px-2 text-xs"><option value="">Change status…</option>{allowed[cohort.status].map((value) => <option key={value} value={value}>{value.toLowerCase()}</option>)}</select> : null; })()}
                  {["DRAFT", "CANCELLED", "ARCHIVED"].includes(cohort.status) ? <ActionButton variant="danger" disabled={deleteCohort.isPending} onClick={() => { if (window.confirm("Soft-delete cohort " + cohort.name + "? This preserves its audit history.")) deleteCohort.mutate(cohort.id); }}>Delete</ActionButton> : null}
                </div>
              </article>
            ))}
          </div>
         ) : <EmptyState>No cohorts match these filters.</EmptyState>}
        {cohorts.data?.meta?.pages && cohorts.data.meta.pages > 1 ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"><p className="text-xs text-muted-foreground">Page {cohorts.data.meta.page ?? page} of {cohorts.data.meta.pages} · {cohorts.data.meta.total ?? 0} cohorts</p><div className="flex gap-2"><ActionButton disabled={page <= 1 || cohorts.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</ActionButton><ActionButton disabled={!cohorts.data.meta.hasMore || cohorts.isFetching} onClick={() => setPage((value) => value + 1)}>Next</ActionButton></div></div> : null}
      </Panel>
    </div>
  );
}

interface AdminStudent {
  id: string;
  userId: string;
  studentCode: string | null;
  status: "ACTIVE" | "SUSPENDED" | "ALUMNI" | "WITHDRAWN";
  registrationSource: string;
  registeredAt: string;
  user: { id: string; name: string | null; email: string; phone: string | null };
}

interface AdminStudentList {
  items: AdminStudent[];
  nextCursor: { cursorCreatedAt: string; cursorId: string } | null;
}

interface AdminStudentImportBatch {
  id: string;
  status: "QUEUED" | "PROCESSING" | "COMPLETED" | "COMPLETED_WITH_ERRORS" | "FAILED";
  totalRows: number;
  successRows: number;
  failedRows: number;
  errors: Array<{ row?: number; email?: string; code?: string; message?: string }> | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export function AdminStudentsPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [registerCohortId, setRegisterCohortId] = useState("");
  const [importCohortId, setImportCohortId] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [sendInvite, setSendInvite] = useState(true);
  const [importBatchId, setImportBatchId] = useState("");
  const [reasonById, setReasonById] = useState<Record<string, string>>({});
  const [statusById, setStatusById] = useState<Record<string, AdminStudent["status"]>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const students = useInfiniteQuery({
    queryKey: ["admin", "students", search, statusFilter],
    initialPageParam: null as AdminStudentList["nextCursor"],
    queryFn: async ({ pageParam }) => {
      const query = new URLSearchParams({ limit: "50" });
      if (search.trim()) query.set("search", search.trim());
      if (statusFilter) query.set("status", statusFilter);
      if (pageParam) {
        query.set("cursorCreatedAt", pageParam.cursorCreatedAt);
        query.set("cursorId", pageParam.cursorId);
      }
      const response = await apiClient.get<AdminStudentList>(`/students?${query.toString()}`);
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load students.");
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const register = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<AdminStudent>("/students", {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        studentCode: studentCode.trim() || undefined,
        cohortId: registerCohortId.trim() || undefined,
      });
      if (!response.success) throw new Error(response.message ?? "Could not register student.");
    },
    onSuccess: async () => {
      setName(""); setEmail(""); setPhone(""); setStudentCode(""); setRegisterCohortId(""); setError(""); setMessage("Student profile created.");
      await client.invalidateQueries({ queryKey: ["admin", "students"] });
    },
    onError: (e) => { setError(e instanceof Error ? e.message : "Could not register student."); setMessage(""); },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: AdminStudent["status"]; reason: string }) => {
      const response = await apiClient.patch<AdminStudent>(`/students/${id}/status`, { status, reason });
      if (!response.success) throw new Error(response.message ?? "Could not update student status.");
    },
    onSuccess: async () => {
      setMessage("Student status updated."); setError("");
      await client.invalidateQueries({ queryKey: ["admin", "students"] });
    },
    onError: (e) => { setError(e instanceof Error ? e.message : "Could not update student status."); setMessage(""); },
  });

  const importBatch = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<{ id: string }>("/students/imports", {
        fileUrl: fileUrl.trim(),
        cohortId: importCohortId.trim() || undefined,
        sendInvite,
      });
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not queue student import.");
      return response.data;
    },
    onSuccess: async (batch) => {
      setImportBatchId(batch.id); setMessage("Student import queued. Processing status will update below."); setError(""); setFileUrl("");
      await client.invalidateQueries({ queryKey: ["admin", "students"] });
    },
    onError: (e) => { setError(e instanceof Error ? e.message : "Could not queue student import."); setMessage(""); },
  });

  const importStatus = useQuery({
    queryKey: ["admin", "student-import", importBatchId],
    enabled: !!importBatchId,
    queryFn: async () => {
      const response = await apiClient.get<AdminStudentImportBatch>(`/students/imports/${encodeURIComponent(importBatchId)}`);
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load import status.");
      return response.data;
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "COMPLETED" || status === "COMPLETED_WITH_ERRORS" || status === "FAILED" ? false : 4_000;
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="People" title="Student management" description="Register student profiles, monitor their status and queue CSV imports." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Register a student">
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setError(""); setMessage(""); register.mutate(); }}>
            <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            <Field label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Field label="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Field label="Student code (optional)" value={studentCode} onChange={(e) => setStudentCode(e.target.value)} />
            <div className="sm:col-span-2"><Field label="Cohort ID (optional)" value={registerCohortId} onChange={(e) => setRegisterCohortId(e.target.value)} placeholder="UUID of an existing cohort" /></div>
            <div className="sm:col-span-2"><button type="submit" disabled={register.isPending || !name.trim() || !email.trim()} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{register.isPending ? "Registering…" : "Register student"}</button></div>
          </form>
        </Panel>
        <Panel title="Import students from CSV">
          <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); setError(""); setMessage(""); importBatch.mutate(); }}>
            <Field label="Pre-uploaded CSV file URL" type="url" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} required placeholder="https://" />
            <Field label="Cohort ID (optional)" value={importCohortId} onChange={(e) => setImportCohortId(e.target.value)} placeholder="UUID of an existing cohort" />
            <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={sendInvite} onChange={(e) => setSendInvite(e.target.checked)} /> Send account invitations</label>
            <button type="submit" disabled={importBatch.isPending || !fileUrl.trim()} className="h-10 w-fit rounded-lg border border-border px-4 text-sm font-semibold text-foreground disabled:opacity-50">{importBatch.isPending ? "Queueing…" : "Queue CSV import"}</button>
          </form>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">The backend accepts a hosted file URL; direct CSV upload is not exposed by the current API.</p>
        </Panel>
      </div>
      {message ? <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">{message}</p> : null}
      {error ? <ErrorMessage message={error} /> : null}
      {importBatchId ? <Panel title="CSV import processing" action={<span className="text-xs text-muted-foreground">Batch {importBatchId.slice(0, 8)}</span>}>
        {importStatus.isPending ? <EmptyState>Checking import status…</EmptyState> : importStatus.isError ? <div className="flex flex-wrap items-center gap-3"><ErrorMessage message={importStatus.error.message} /><ActionButton onClick={() => void importStatus.refetch()}>Retry status</ActionButton></div> : importStatus.data ? <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["Status", importStatus.data.status.replaceAll("_", " ").toLowerCase()], ["Rows", String(importStatus.data.totalRows)], ["Imported", String(importStatus.data.successRows)], ["Failed", String(importStatus.data.failedRows)]].map(([label, value]) => <div key={label} className="border-l-2 border-border pl-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold capitalize tabular-nums">{value}</p></div>)}
          </div>
          {importStatus.data.status === "QUEUED" || importStatus.data.status === "PROCESSING" ? <p className="mt-4 text-xs text-muted-foreground">This batch refreshes automatically while the worker is processing it.</p> : null}
          {importStatus.data.errors?.length ? <div className="mt-4 border-t border-border pt-3"><p className="text-sm font-semibold">Import errors ({importStatus.data.errors.length})</p><div className="mt-2 max-h-64 overflow-auto divide-y divide-border">{importStatus.data.errors.slice(0, 50).map((item, index) => <div key={index} className="py-2 text-xs"><p className="font-medium text-foreground">Row {item.row ?? "—"} · {item.email ?? "Unknown email"}</p><p className="mt-0.5 text-muted-foreground">{item.message ?? item.code ?? "Import failed"}</p></div>)}</div></div> : null}
          {importStatus.data.completedAt ? <p className="mt-3 text-xs text-muted-foreground">Completed {new Date(importStatus.data.completedAt).toLocaleString("en-NG")}</p> : null}
        </> : null}
      </Panel> : null}
      <Panel title="Student register" action={
        <div className="flex flex-wrap gap-2">
          <input aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or student code" className="h-9 w-56 rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          <select aria-label="Filter students by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-xs"><option value="">All statuses</option>{["ACTIVE", "SUSPENDED", "ALUMNI", "WITHDRAWN"].map((v) => <option key={v} value={v}>{v.toLowerCase()}</option>)}</select>
        </div>
      }>
        {students.isPending ? <EmptyState>Loading students…</EmptyState> : students.isError ? <ErrorMessage message={students.error.message} /> : (students.data?.pages.flatMap((page) => page.items) ?? []).length ? (
          <div className="divide-y divide-border">
            {(students.data?.pages.flatMap((page) => page.items) ?? []).map((student) => (
              <article key={student.id} className="flex flex-col gap-3 py-4 first:pt-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <Link href={`/admin/students/${student.user.id}`} className="font-semibold text-foreground hover:text-primary">{student.user.name ?? "Unnamed student"}</Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">{student.user.email} · {student.studentCode ?? "No student code"} · {student.registrationSource.toLowerCase().replaceAll("_", " ")}</p>
                  </div>
                  <span className="w-fit rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">{student.status.toLowerCase()}</span>
                </div>
                <form className="grid gap-2 sm:grid-cols-[minmax(8rem,0.7fr)_minmax(12rem,1fr)_auto]" onSubmit={(event) => { event.preventDefault(); updateStatus.mutate({ id: student.id, status: statusById[student.id] ?? student.status, reason: reasonById[student.id] ?? "" }); }}>
                  <select aria-label={`New status for ${student.user.name ?? student.user.email}`} value={statusById[student.id] ?? student.status} onChange={(e) => setStatusById((current) => ({ ...current, [student.id]: e.target.value as AdminStudent["status"] }))} className="h-9 rounded-lg border border-input bg-background px-2 text-xs">
                    {["ACTIVE", "SUSPENDED", "ALUMNI", "WITHDRAWN"].map((v) => <option key={v} value={v}>{v.toLowerCase()}</option>)}
                  </select>
                  <input aria-label={`Reason for updating ${student.user.name ?? student.user.email}`} value={reasonById[student.id] ?? ""} onChange={(e) => setReasonById((current) => ({ ...current, [student.id]: e.target.value }))} minLength={3} maxLength={500} required placeholder="Reason for status change" className="h-9 rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  <button type="submit" disabled={updateStatus.isPending || (statusById[student.id] ?? student.status) === student.status || (reasonById[student.id] ?? "").trim().length < 3} className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-foreground disabled:opacity-50">Update status</button>
                </form>
              </article>
            ))}
          </div>
        ) : <EmptyState>No students match this filter.</EmptyState>}
        {students.hasNextPage ? <div className="pt-4 text-center"><button type="button" onClick={() => void students.fetchNextPage()} disabled={students.isFetchingNextPage} className="h-9 rounded-lg border border-border px-4 text-xs font-semibold text-foreground disabled:opacity-50">{students.isFetchingNextPage ? "Loading…" : "Load more students"}</button></div> : null}
      </Panel>
    </div>
  );
}


interface AdminCourse {
  id: string;
  title: string;
  code: string;
  slug: string;
  description: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";
  issuesCertificate: boolean;
  thumbnail?: string | null;
  videoPreview?: string | null;
  pricings?: Array<{ id: string; name: string | null; price: string | number; currency: string; isFree: boolean; accessDurationDays: number | null }>;
}

interface AdminProgramOption {
  id: string;
  title: string;
  slug: string;
  status: string;
}

export function AdminCoursesPage() {
  const client = useQueryClient();
  const [courseOffset, setCourseOffset] = useState(0);
  const [courseSearchInput, setCourseSearchInput] = useState("");
  const courseSearch = useDebouncedValue(courseSearchInput);
  const [courseStatusFilter, setCourseStatusFilter] = useState<AdminCourse["status"] | "">("");
  const [programId, setProgramId] = useState("");
  const [programSearch, setProgramSearch] = useState("");
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<AdminCourse["level"]>("BEGINNER");
  const [issuesCertificate, setIssuesCertificate] = useState(false);
  const [pricingName, setPricingName] = useState("Standard");
  const [price, setPrice] = useState("0");
  const [currency, setCurrency] = useState("NGN");
  const [isFree, setIsFree] = useState(false);
  const [accessDays, setAccessDays] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [videoPreview, setVideoPreview] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const resetCourseForm = () => { setEditingCourseId(null); setProgramId(""); setProgramSearch(""); setTitle(""); setCode(""); setDescription(""); setLevel("BEGINNER"); setIssuesCertificate(false); setPricingName("Standard"); setPrice("0"); setCurrency("NGN"); setIsFree(false); setAccessDays(""); setThumbnail(""); setVideoPreview(""); setError(""); setShowForm(false); };

  const programs = useQuery({
    queryKey: ["admin", "program-options", programSearch],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "50", offset: "0" });
      if (programSearch.trim()) params.set("q", programSearch.trim());
      const response = await apiClient.get<AdminProgramOption[]>("/programs?" + params.toString()) as ApiList<AdminProgramOption>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load programmes.");
      return response.data;
    },
  });
  const courses = useQuery({
    queryKey: ["admin", "courses", courseSearch, courseStatusFilter, courseOffset],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "50", offset: String(courseOffset) });
      if (courseSearch) params.set("q", courseSearch);
      if (courseStatusFilter) params.set("status", courseStatusFilter);
      const response = await apiClient.get<AdminCourse[]>("/courses?" + params.toString()) as ApiList<AdminCourse>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load courses.");
      return { items: response.data, meta: response.meta };
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!editingCourseId && !programId) throw new Error("Select a programme for this course.");
      const numericPrice = isFree ? 0 : Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) throw new Error("Enter a valid course price.");
      const metadata = {
        title: title.trim(),
        code: code.trim(),
        description: description.trim(),
        level,
        issuesCertificate,
        thumbnail: thumbnail.trim() || undefined,
        videoPreview: videoPreview.trim() || undefined,
      };
      const response = editingCourseId
        ? await apiClient.patch<AdminCourse>(`/courses/${encodeURIComponent(editingCourseId)}`, metadata)
        : await apiClient.post<AdminCourse>(`/programs/${encodeURIComponent(programId)}/courses`, {
            ...metadata,
            status: "DRAFT",
            tags: [],
            pricings: [{
              name: pricingName.trim() || "Standard",
              price: numericPrice,
              isFree,
              currency: currency.trim().toUpperCase(),
              accessDurationDays: accessDays ? Number(accessDays) : null,
              sortOrder: 0,
              isActive: true,
            }],
          });
      if (!response.success) throw new Error(response.message ?? "Could not save course.");
    },
    onSuccess: async () => {
      resetCourseForm();
      await client.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save course."),
  });

  const editCourse = (course: AdminCourse) => {
    setEditingCourseId(course.id);
    setTitle(course.title);
    setCode(course.code);
    setDescription(course.description);
    setLevel(course.level);
    setIssuesCertificate(course.issuesCertificate);
    setThumbnail(course.thumbnail ?? "");
    setVideoPreview(course.videoPreview ?? "");
    setError("");
    setShowForm(true);
  };

  const action = useMutation({
    mutationFn: async ({ id, operation }: { id: string; operation: "publish" | "unpublish" | "archive" | "delete" }) => {
      const response = operation === "delete"
        ? await apiClient.delete<unknown>(`/courses/${encodeURIComponent(id)}`)
        : await apiClient.post<AdminCourse>(`/courses/${encodeURIComponent(id)}/${operation}`);
      if (!response.success) throw new Error(response.message ?? "Course operation failed.");
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin", "courses"] }),
    onError: (e) => setError(e instanceof Error ? e.message : "Course operation failed."),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Catalogue" title="Course management" description="Create course records, configure pricing and manage publishing. Open a course to author its curriculum." actions={
        <button type="button" onClick={() => { if (showForm) resetCourseForm(); else setShowForm(true); }} className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring">
          {showForm ? "Close editor" : "New course"}
        </button>
      } />
      {error ? <ErrorMessage message={error} /> : null}
      {showForm ? <Panel title={editingCourseId ? "Edit course" : "Create a course"}>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setError(""); save.mutate(); }}>
          <div className="grid gap-2 sm:col-span-2">
            <Field label="Find programme" value={programSearch} onChange={(e) => setProgramSearch(e.target.value)} placeholder="Search programme title" disabled={!!editingCourseId} />
            <label className="grid gap-1.5 text-sm font-medium text-foreground">Programme
              <select value={programId} onChange={(e) => setProgramId(e.target.value)} required={!editingCourseId} disabled={!!editingCourseId} className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal">
                <option value="">Select programme</option>
                {programs.data?.map((program) => <option key={program.id} value={program.id}>{program.title} · {program.status.toLowerCase()}</option>)}
              </select>
            </label>
          </div>
          <Field label="Course title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
          <Field label="Course code" value={code} onChange={(e) => setCode(e.target.value)} required minLength={2} maxLength={50} />
          <label className="grid gap-1.5 text-sm font-medium text-foreground">Level
            <select value={level} onChange={(e) => setLevel(e.target.value as AdminCourse["level"])} className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal">
              {["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"].map((v) => <option key={v} value={v}>{v.toLowerCase()}</option>)}
            </select>
          </label>
          <Field label="Pricing tier name" value={pricingName} onChange={(e) => setPricingName(e.target.value)} maxLength={100} disabled={!!editingCourseId} />
          <div className="sm:col-span-2">
            <label className="grid gap-1.5 text-sm font-medium text-foreground">Description
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} required minLength={10} maxLength={5000} rows={3} className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
          </div>
          <Field label="Price" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} disabled={isFree || !!editingCourseId} required />
          <Field label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)} minLength={3} maxLength={3} required disabled={!!editingCourseId} />
          <Field label="Access duration in days (blank = lifetime)" type="number" min={1} max={3650} value={accessDays} onChange={(e) => setAccessDays(e.target.value)} disabled={!!editingCourseId} />
          <Field label="Thumbnail URL (optional)" type="url" value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} placeholder="https://" />
          <Field label="Preview video URL (optional)" type="url" value={videoPreview} onChange={(e) => setVideoPreview(e.target.value)} placeholder="https://" />
          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={isFree} disabled={!!editingCourseId} onChange={(e) => { setIsFree(e.target.checked); if (e.target.checked) setPrice("0"); }} /> Free course</label>
            <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={issuesCertificate} onChange={(e) => setIssuesCertificate(e.target.checked)} /> Issues a certificate</label>
          </div>
          {editingCourseId ? <p className="text-xs text-muted-foreground sm:col-span-2">Existing pricing tiers are preserved. The current backend does not expose separate pricing-tier management, so existing prices cannot be edited from this workspace.</p> : null}
          <div className="sm:col-span-2"><button type="submit" disabled={save.isPending || (!editingCourseId && !programId) || !title.trim() || !code.trim() || !description.trim()} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{save.isPending ? "Saving…" : editingCourseId ? "Save course" : "Create draft course"}</button>
            {editingCourseId ? <ActionButton onClick={resetCourseForm}>Cancel edit</ActionButton> : null}</div>
        </form>
      </Panel> : null}

      <Panel title="Course catalogue" action={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <input type="search" aria-label="Search courses" value={courseSearchInput} onChange={(event) => { setCourseSearchInput(event.target.value); setCourseOffset(0); }} placeholder="Search courses" className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:w-48" />
          <select aria-label="Filter courses by status" value={courseStatusFilter} onChange={(event) => { setCourseStatusFilter(event.target.value as AdminCourse["status"] | ""); setCourseOffset(0); }} className="h-9 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <option value="">All statuses</option>
            {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((status) => <option key={status} value={status}>{status.toLowerCase()}</option>)}
          </select>
          <span className="text-xs text-muted-foreground sm:whitespace-nowrap">{courses.data?.meta?.total ?? "—"} total</span>
        </div>
      }>
        {courses.isPending ? <EmptyState>Loading courses…</EmptyState> : courses.isError ? <ErrorMessage message={courses.error.message} /> : courses.data?.items.length ? (
          <div className="divide-y divide-border">
            {courses.data.items.map((course) => (
              <article key={course.id} className="flex flex-col gap-3 py-4 first:pt-1 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <Link href={`/admin/courses/${course.id}`} className="font-semibold text-foreground hover:text-primary">{course.title}</Link>
                  <p className="mt-1 text-xs text-muted-foreground">{course.code} · {course.level.toLowerCase()} · {course.status.toLowerCase()}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/admin/courses/${course.id}`} className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted/50">Curriculum</Link>
                  <ActionButton onClick={() => editCourse(course)}>Edit</ActionButton>
                  {course.status === "DRAFT" ? <ActionButton disabled={action.isPending} onClick={() => action.mutate({ id: course.id, operation: "publish" })}>Publish</ActionButton> : null}
                  {course.status === "PUBLISHED" ? <ActionButton disabled={action.isPending} onClick={() => action.mutate({ id: course.id, operation: "unpublish" })}>Unpublish</ActionButton> : null}
                  {course.status !== "ARCHIVED" ? <ActionButton disabled={action.isPending} onClick={() => action.mutate({ id: course.id, operation: "archive" })}>Archive</ActionButton> : null}
                  <ActionButton variant="danger" disabled={action.isPending} onClick={() => { if (window.confirm(`Delete course “${course.title}”? This is a destructive administrative action.`)) action.mutate({ id: course.id, operation: "delete" }); }}>Delete</ActionButton>
                </div>
              </article>
            ))}
          </div>
        ) : <EmptyState>{courseSearch || courseStatusFilter ? "No courses match these filters." : "No courses found."}</EmptyState>}
        {courses.data?.meta?.hasMore || courseOffset > 0 ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"><p className="text-xs text-muted-foreground">Showing {courseOffset + 1}–{courseOffset + (courses.data?.items.length ?? 0)} of {courses.data?.meta?.total ?? "—"}</p><div className="flex gap-2"><ActionButton disabled={courseOffset <= 0 || courses.isFetching} onClick={() => setCourseOffset((value) => Math.max(0, value - 50))}>Previous</ActionButton><ActionButton disabled={!courses.data?.meta?.hasMore || courses.isFetching} onClick={() => setCourseOffset((value) => value + 50)}>Next</ActionButton></div></div> : null}
      </Panel>
    </div>
  );
}

export { AdminTeamPage } from "./AdminTeamPage";
