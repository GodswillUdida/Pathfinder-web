"use client";

import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import { PageHeader, Panel } from "@/features/dashboard/parts";
import { ErrorMessage, EmptyState, Field, ActionButton, type ApiList } from "@/features/admin/ui";
import type { AdminCourse } from "./adminCoursesClient";


interface AdminAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: "ALL_STUDENTS" | "TARGETED";
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
}

export { AdminApplicationsPage } from "./AdminApplicationsPage";
export { AdminCohortsPage } from "./AdminCohortsPage";
export { AdminCoursesPage } from "./AdminCoursesPage";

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
