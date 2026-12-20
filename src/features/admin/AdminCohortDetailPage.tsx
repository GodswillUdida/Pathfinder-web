"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Plus } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { PageHeader, Panel } from "@/features/dashboard/parts";

type Envelope<T> = { success: boolean; message?: string; data?: T; meta?: { total?: number; page?: number; pages?: number; hasMore?: boolean } };
type CohortStatus = "DRAFT" | "UPCOMING" | "ACTIVE" | "COMPLETED" | "ARCHIVED" | "CANCELLED";
type MemberStatus = "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REMOVED" | "COMPLETED";

interface CohortOffer {
  id: string; name: string; price: string | number; currency: string; includesCourseAccess: boolean;
  bonusDays: number; opensAt: string | null; closesAt: string | null; isActive: boolean; sortOrder: number;
}
interface CohortCourse {
  id: string; courseId: string; course: { id: string; title: string; slug: string; status: string };
}
interface CohortInstructor {
  id: string; userId: string; user: { id: string; name: string | null; email: string; role: string };
}
interface AdminCohortDetail {
  id: string; name: string; slug: string; description: string | null; centre: string | null; status: CohortStatus;
  startsAt: string | null; endsAt: string | null; capacity: number | null; createdAt: string;
  courses: CohortCourse[]; offers: CohortOffer[]; instructors: CohortInstructor[]; _count: { members: number };
  seats?: { capacity: number | null; heldSeats: number; available: number | null; pendingHolds: number };
}
interface CohortMember {
  id: string; userId: string; status: MemberStatus; source: string; joinedAt: string; leftAt: string | null; expiresAt: string | null;
  student: { id: string; status: string; user: { id: string; name: string | null; email: string } };
}
interface StudentOption { id: string; studentCode: string | null; status: string; user: { id: string; name: string | null; email: string } }
interface UserOption { id: string; name: string | null; email: string; role: string }
interface CourseOption { id: string; title: string; code: string | null; status: string }

const statuses: CohortStatus[] = ["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "ARCHIVED", "CANCELLED"];
const inputClass = "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";
const buttonClass = "inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
const primaryClass = "inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
const dangerClass = "inline-flex min-h-9 items-center justify-center rounded-lg border border-destructive/30 px-3 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

function unwrap<T>(response: Envelope<T>): T {
  if (!response.success || response.data == null) throw new Error(response.message ?? "The request could not be completed.");
  return response.data;
}
function ErrorText({ children }: { children: string }) { return <p role="alert" className="text-sm text-destructive">{children}</p>; }
function EmptyText({ children }: { children: string }) { return <p className="py-5 text-sm text-muted-foreground">{children}</p>; }
function LabelField({ label, value, onChange, type = "text", required = false, min, max, step, placeholder, disabled = false }: {
  label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: number; max?: number; step?: string; placeholder?: string; disabled?: boolean;
}) {
  return <label className="grid min-w-0 gap-1.5 text-xs font-medium text-muted-foreground">{label}<input className={inputClass} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} min={min} max={max} step={step} placeholder={placeholder} disabled={disabled} /></label>;
}
function formatDate(value: string | null) { return value ? new Date(value).toLocaleDateString("en-NG", { dateStyle: "medium" }) : "Not set"; }
function toLocalInput(value: string | null) { if (!value) return ""; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }

function useCohortMutation<TInput>(cohortId: string, mutationFn: (input: TInput) => Promise<unknown>, onDone: () => void, onFailure: (reason: unknown) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      onDone();
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin", "cohort", cohortId] }),
        client.invalidateQueries({ queryKey: ["admin", "cohort-members", cohortId] }),
        client.invalidateQueries({ queryKey: ["admin", "cohorts"] }),
        client.invalidateQueries({ queryKey: ["admin", "cohort-student-options"] }),
      ]);
    },
    onError: onFailure,
  });
}

export function AdminCohortDetailPage({ cohortId }: { cohortId: string }) {
  const client = useQueryClient();
  const [memberStatus, setMemberStatus] = useState("");
  const [memberPage, setMemberPage] = useState(1);
  const [memberReason, setMemberReason] = useState<Record<string, string>>({});
  const [grantStudentId, setGrantStudentId] = useState("");
  const [grantReason, setGrantReason] = useState("Administrative cohort seat grant");
  const [grantExpiry, setGrantExpiry] = useState("");
  const [grantExpiryMode, setGrantExpiryMode] = useState<"cohort-end" | "custom" | "permanent">("cohort-end");
  const [studentSearch, setStudentSearch] = useState("");
  const [instructorSearch, setInstructorSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [courseId, setCourseId] = useState("");
  const [offerEditingId, setOfferEditingId] = useState<string | null>(null);
  const [offerName, setOfferName] = useState("");
  const [offerPrice, setOfferPrice] = useState("0");
  const [offerCurrency, setOfferCurrency] = useState("NGN");
  const [offerBonusDays, setOfferBonusDays] = useState("0");
  const [offerIncludesCourse, setOfferIncludesCourse] = useState(true);
  const [offerActive, setOfferActive] = useState(true);
  const [offerOpensAt, setOfferOpensAt] = useState("");
  const [offerClosesAt, setOfferClosesAt] = useState("");
  const [offerSortOrder, setOfferSortOrder] = useState("0");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const cohort = useQuery({
    queryKey: ["admin", "cohort", cohortId],
    queryFn: async () => unwrap(await apiClient.get<AdminCohortDetail>(`/admin/cohorts/${encodeURIComponent(cohortId)}`)),
  });
  const members = useQuery({
    queryKey: ["admin", "cohort-members", cohortId, memberStatus, memberPage],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(memberPage), limit: "50" });
      if (memberStatus) params.set("status", memberStatus);
      const response = await apiClient.get<CohortMember[]>(`/admin/cohorts/${encodeURIComponent(cohortId)}/members?${params}`) as Envelope<CohortMember[]>;
      if (!response.success || !response.data) throw new Error(response.message ?? "Could not load cohort members.");
      return { rows: response.data, total: response.meta?.total ?? response.data.length, page: response.meta?.page ?? memberPage, pages: response.meta?.pages ?? 1, hasMore: response.meta?.hasMore ?? false };
    },
  });
  const students = useQuery({
    queryKey: ["admin", "cohort-student-options", studentSearch],
    enabled: true,
    queryFn: async () => {
      const params = new URLSearchParams({ status: "ACTIVE", limit: "100" });
      if (studentSearch.trim()) params.set("search", studentSearch.trim());
      const response = await apiClient.get<{ items: StudentOption[] }>(`/students?${params}`);
      return unwrap(response).items;
    },
  });
  const users = useQuery({
    queryKey: ["admin", "cohort-user-options", userPage],
    queryFn: async () => {
      const response = await apiClient.get<unknown>(`/auth/users?page=${userPage}&pageSize=100`) as Envelope<never> & { users?: UserOption[]; totalPages?: number; total?: number };
      if (!response.success || !response.users) throw new Error(response.message ?? "Could not load staff directory.");
      return { users: response.users, totalPages: response.totalPages ?? 1 };
    },
  });
  const courses = useQuery({
    queryKey: ["admin", "cohort-course-options"],
    queryFn: async () => {
      const response = await apiClient.get<CourseOption[]>("/courses?page=1&limit=50");
      return unwrap(response).filter((course) => course.status === "PUBLISHED");
    },
  });

  const mutationSucceeded = () => { setError(""); setNotice("Changes saved."); };
  const mutationFailed = (reason: unknown) => { setError(reason instanceof Error ? reason.message : "The operation could not be completed."); setNotice(""); };
  const assignInstructor = useCohortMutation<string>(cohortId, async (userId) => unwrap(await apiClient.post(`/admin/cohorts/${cohortId}/instructors`, { userId })), mutationSucceeded, mutationFailed);
  const removeInstructor = useCohortMutation<string>(cohortId, async (userId) => unwrap(await apiClient.delete(`/admin/cohorts/${cohortId}/instructors/${userId}`)), mutationSucceeded, mutationFailed);
  const addCourse = useCohortMutation<string>(cohortId, async (id) => unwrap(await apiClient.post(`/admin/cohorts/${cohortId}/courses`, { courseId: id })), mutationSucceeded, mutationFailed);
  const removeCourse = useCohortMutation<string>(cohortId, async (id) => unwrap(await apiClient.delete(`/admin/cohorts/${cohortId}/courses/${id}`)), mutationSucceeded, mutationFailed);
  const grantMember = useCohortMutation<void>(cohortId, async () => unwrap(await apiClient.post(`/admin/cohorts/${cohortId}/members`, {
    userId: grantStudentId,
    expiresAt: grantExpiryMode === "permanent" ? null : grantExpiryMode === "custom" && grantExpiry ? new Date(grantExpiry).toISOString() : undefined,
    reason: grantReason.trim(),
  })), mutationSucceeded, mutationFailed);
  const changeMember = useCohortMutation<{ id: string; action: "suspend" | "remove" | "reactivate" | "complete"; reason: string }>(cohortId, async ({ id, action, reason }) => unwrap(await apiClient.post(`/admin/cohorts/members/${id}/${action}`, { reason: reason.trim() || undefined })), mutationSucceeded, mutationFailed);
  const saveOffer = useCohortMutation<void>(cohortId, async () => {
    const price = Number(offerPrice);
    const bonusDays = Number(offerBonusDays);
    const sortOrder = Number(offerSortOrder);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(bonusDays) || bonusDays < 0 || !Number.isInteger(sortOrder)) {
      throw new Error("Enter a valid offer price, bonus-day value and display order.");
    }
    if (offerOpensAt && offerClosesAt && new Date(offerClosesAt) < new Date(offerOpensAt)) {
      throw new Error("The offer closing date must be after its opening date.");
    }
    const payload = {
      name: offerName.trim(), price, currency: offerCurrency.trim().toUpperCase(), includesCourseAccess: offerIncludesCourse,
      bonusDays, isActive: offerActive, sortOrder,
      opensAt: offerOpensAt ? new Date(offerOpensAt).toISOString() : null,
      closesAt: offerClosesAt ? new Date(offerClosesAt).toISOString() : null,
    };
    if (offerEditingId) return unwrap(await apiClient.patch(`/admin/cohorts/offers/${offerEditingId}`, payload));
    return unwrap(await apiClient.post(`/admin/cohorts/${cohortId}/offers`, payload));
  }, mutationSucceeded, mutationFailed);
  const toggleOffer = useCohortMutation<{ id: string; active: boolean }>(cohortId, async ({ id, active }) => unwrap(await apiClient.post(`/admin/cohorts/offers/${id}/${active ? "activate" : "deactivate"}`)), mutationSucceeded, mutationFailed);

  const assignedInstructorIds = useMemo(() => new Set(cohort.data?.instructors.map((row) => row.userId) ?? []), [cohort.data?.instructors]);
  const instructorOptions = (users.data?.users ?? []).filter((user) =>
    ["instructor", "admin", "superadmin"].includes(user.role) && !assignedInstructorIds.has(user.id) &&
    (instructorSearch.trim() === "" || `${user.name ?? ""} ${user.email}`.toLowerCase().includes(instructorSearch.toLowerCase())),
  );
  const availableCourses = (courses.data ?? []).filter((course) => !cohort.data?.courses.some((row) => row.courseId === course.id));

  function resetOffer() {
    setOfferEditingId(null); setOfferName(""); setOfferPrice("0"); setOfferCurrency("NGN"); setOfferBonusDays("0");
    setOfferIncludesCourse(true); setOfferActive(true); setOfferOpensAt(""); setOfferClosesAt(""); setOfferSortOrder("0");
  }
  function editOffer(offer: CohortOffer) {
    setOfferEditingId(offer.id); setOfferName(offer.name); setOfferPrice(String(offer.price)); setOfferCurrency(offer.currency);
    setOfferBonusDays(String(offer.bonusDays)); setOfferIncludesCourse(offer.includesCourseAccess); setOfferActive(offer.isActive);
    setOfferOpensAt(toLocalInput(offer.opensAt)); setOfferClosesAt(toLocalInput(offer.closesAt)); setOfferSortOrder(String(offer.sortOrder));
  }

  if (cohort.isPending) return <div className="mx-auto max-w-6xl space-y-4"><div className="h-8 w-40 animate-pulse rounded bg-secondary" /><div className="h-48 animate-pulse rounded-xl bg-secondary" /></div>;
  if (cohort.isError) return <div className="mx-auto max-w-6xl space-y-4"><Link href="/admin/cohorts" className="text-sm text-primary hover:underline">Back to cohorts</Link><ErrorText>{cohort.error.message}</ErrorText><button className={buttonClass} onClick={() => void cohort.refetch()}>Retry</button></div>;
  if (!cohort.data) return null;
  const data = cohort.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/cohorts" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />Back to cohorts</Link>
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{data.status.toLowerCase()}</span>
      </div>
      <PageHeader eyebrow="Administration · Cohort operations" title={data.name} description={data.description ?? "Manage teaching assignments, course delivery, offers and student memberships for this cohort."} />
      {notice ? <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">{notice}</p> : null}
      {error ? <ErrorText>{error}</ErrorText> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="border-l-2 border-primary pl-3"><p className="text-xs text-muted-foreground">Current members</p><p className="mt-1 text-2xl font-semibold tabular-nums">{data._count.members}</p></div>
        <div className="border-l-2 border-border pl-3"><p className="text-xs text-muted-foreground">Assigned courses</p><p className="mt-1 text-2xl font-semibold tabular-nums">{data.courses.length}</p></div>
        <div className="border-l-2 border-border pl-3"><p className="text-xs text-muted-foreground">Instructors</p><p className="mt-1 text-2xl font-semibold tabular-nums">{data.instructors.length}</p></div>
        <div className="border-l-2 border-border pl-3"><p className="text-xs text-muted-foreground">Seats used</p><p className="mt-1 text-2xl font-semibold tabular-nums">{data.seats?.heldSeats ?? data._count.members}</p></div>
        <div className="border-l-2 border-border pl-3"><p className="text-xs text-muted-foreground">Seats available</p><p className="mt-1 text-2xl font-semibold tabular-nums">{data.seats?.available ?? (data.capacity === null ? "Unlimited" : "—")}</p></div>
      </div>

      <Panel title="Cohort record">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="text-xs text-muted-foreground">Slug</dt><dd className="mt-1 font-medium">{data.slug}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Centre</dt><dd className="mt-1 font-medium">{data.centre ?? "Not set"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Start date</dt><dd className="mt-1 font-medium">{formatDate(data.startsAt)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">End date</dt><dd className="mt-1 font-medium">{formatDate(data.endsAt)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Capacity</dt><dd className="mt-1 font-medium">{data.capacity ?? "Unlimited"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Created</dt><dd className="mt-1 font-medium">{formatDate(data.createdAt)}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">Edit the cohort&apos;s core details from the <Link href="/admin/cohorts" className="font-semibold text-primary hover:underline">cohort register</Link>. Seat grants and membership changes are audited by the backend.</p>
      </Panel>

      <Panel title="Instructor assignments" action={<span className="text-xs text-muted-foreground">{data.instructors.length} assigned</span>}>
        {data.instructors.length ? <div className="divide-y divide-border">{data.instructors.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"><div><p className="text-sm font-semibold">{row.user.name ?? "Unnamed staff member"}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.user.email} · {row.user.role}</p></div><button className={dangerClass} disabled={removeInstructor.isPending} onClick={() => { if (window.confirm(`Remove ${row.user.name ?? row.user.email} from this cohort?`)) removeInstructor.mutate(row.userId); }}>Remove assignment</button></div>)}</div> : <EmptyText>No instructors are assigned yet.</EmptyText>}
        <div className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-[1fr_1fr_auto]">
          <input className={inputClass} value={instructorSearch} onChange={(e) => setInstructorSearch(e.target.value)} placeholder="Filter staff on this directory page" aria-label="Filter staff" />
          <select className={inputClass} value="" onChange={(e) => { if (e.target.value) assignInstructor.mutate(e.target.value); }} aria-label="Assign an instructor"><option value="">Choose instructor / admin</option>{instructorOptions.map((user) => <option key={user.id} value={user.id}>{user.name ?? user.email} · {user.role}</option>)}</select>
          <button className={buttonClass} type="button" onClick={() => setUserPage((page) => Math.max(1, page - 1))} disabled={userPage <= 1}>Previous staff</button>
          <button className={buttonClass} type="button" onClick={() => setUserPage((page) => page + 1)} disabled={userPage >= (users.data?.totalPages ?? 1) || users.isFetching}>More staff</button>
        </div>
        {users.isError ? <ErrorText>{users.error.message}</ErrorText> : null}
        <p className="mt-2 text-xs text-muted-foreground">Assignments accept instructor, admin or superadmin accounts. The directory is paginated; use the controls to browse additional accounts.</p>
      </Panel>

      <Panel title="Course assignments" action={<span className="text-xs text-muted-foreground">{data.courses.length} linked</span>}>
        {data.courses.length ? <div className="divide-y divide-border">{data.courses.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"><div className="flex min-w-0 items-center gap-3"><BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden /><div className="min-w-0"><p className="truncate text-sm font-semibold">{row.course.title}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.course.status.toLowerCase()} · {row.course.slug}</p></div></div><button className={dangerClass} disabled={removeCourse.isPending} onClick={() => { if (window.confirm(`Remove ${row.course.title} from this cohort? Existing enrollments are preserved.`)) removeCourse.mutate(row.courseId); }}>Remove course</button></div>)}</div> : <EmptyText>No courses are linked to this cohort.</EmptyText>}
        <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
          <select className={inputClass} value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Select published course"><option value="">Select a published course</option>{availableCourses.map((course) => <option key={course.id} value={course.id}>{course.title} · {course.code ?? "No code"}</option>)}</select>
          <button className={primaryClass} type="button" disabled={!courseId || addCourse.isPending} onClick={() => addCourse.mutate(courseId)}><Plus className="mr-2 size-4" aria-hidden />Add course</button>
        </div>
        {courses.isError ? <ErrorText>{courses.error.message}</ErrorText> : null}
        <p className="mt-2 text-xs text-muted-foreground">Only published courses can be attached. Removing a course association does not delete existing enrollments.</p>
      </Panel>

      <Panel title={offerEditingId ? "Edit cohort offer" : "Cohort offers"} action={<span className="text-xs text-muted-foreground">{data.offers.length} offers</span>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabelField label="Offer name" value={offerName} onChange={setOfferName} required />
          <LabelField label="Price" value={offerPrice} onChange={setOfferPrice} type="number" min={0} step="0.01" required />
          <LabelField label="Currency" value={offerCurrency} onChange={setOfferCurrency} required />
          <LabelField label="Bonus access days" value={offerBonusDays} onChange={setOfferBonusDays} type="number" min={0} max={3650} />
          <LabelField label="Opens at (optional)" value={offerOpensAt} onChange={setOfferOpensAt} type="datetime-local" />
          <LabelField label="Closes at (optional)" value={offerClosesAt} onChange={setOfferClosesAt} type="datetime-local" />
          <LabelField label="Sort order" value={offerSortOrder} onChange={setOfferSortOrder} type="number" step="1" />
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={offerIncludesCourse} onChange={(e) => setOfferIncludesCourse(e.target.checked)} /> Includes course access</label>
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={offerActive} onChange={(e) => setOfferActive(e.target.checked)} /> Active offer</label>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-3">
            <button className={primaryClass} type="button" disabled={saveOffer.isPending || !offerName.trim()} onClick={() => saveOffer.mutate()}>{saveOffer.isPending ? "Saving…" : offerEditingId ? "Save offer changes" : "Create offer"}</button>
            {offerEditingId ? <button className={buttonClass} type="button" onClick={resetOffer}>Cancel edit</button> : null}
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">The backend prevents changing commercial terms after paid purchases exist. If an offer has paid purchases, price, currency, course-access and bonus-day changes will be rejected; availability and display metadata can still be adjusted.</p>
        {data.offers.length ? <div className="mt-5 divide-y divide-border border-t border-border">{data.offers.map((offer) => <div key={offer.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="font-semibold text-sm">{offer.name}</p><p className="mt-1 text-xs text-muted-foreground">{offer.currency} {Number(offer.price).toLocaleString("en-NG")} · {offer.includesCourseAccess ? "Course access included" : "Seat only"} · {offer.bonusDays} bonus days · {offer.isActive ? "Active" : "Inactive"}</p><p className="mt-1 text-xs text-muted-foreground">Sale window: {formatDate(offer.opensAt)} – {formatDate(offer.closesAt)} · Order {offer.sortOrder}</p></div><div className="flex flex-wrap gap-2"><button className={buttonClass} type="button" onClick={() => editOffer(offer)}>Edit</button><button className={buttonClass} type="button" disabled={toggleOffer.isPending} onClick={() => toggleOffer.mutate({ id: offer.id, active: !offer.isActive })}>{offer.isActive ? "Deactivate" : "Activate"}</button></div></div>)}</div> : <EmptyText>No cohort offers have been configured.</EmptyText>}
      </Panel>

      <Panel title="Student memberships" action={<span className="text-xs text-muted-foreground">{members.data?.total ?? data._count.members} records</span>}>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input className={inputClass} value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Search active student profiles" aria-label="Search students to grant access" />
          <select className={inputClass} value={grantStudentId} onChange={(e) => setGrantStudentId(e.target.value)} aria-label="Select student to grant cohort access"><option value="">Select active student</option>{(students.data ?? []).map((student) => <option key={student.user.id} value={student.user.id}>{student.user.name ?? student.user.email} · {student.studentCode ?? "No student code"}</option>)}</select>
          <button className={primaryClass} type="button" disabled={!grantStudentId || !grantReason.trim() || (grantExpiryMode === "custom" && !grantExpiry) || grantMember.isPending} onClick={() => grantMember.mutate()}><Plus className="mr-2 size-4" aria-hidden />Grant seat</button>
          <LabelField label="Reason (required)" value={grantReason} onChange={setGrantReason} />
          <label className="grid min-w-0 gap-1.5 text-xs font-medium text-muted-foreground">Membership expiry<select className={inputClass} value={grantExpiryMode} onChange={(e) => setGrantExpiryMode(e.target.value as typeof grantExpiryMode)}><option value="cohort-end">Use cohort end date</option><option value="custom">Custom expiry date</option><option value="permanent">No expiry</option></select></label>
          {grantExpiryMode === "custom" ? <LabelField label="Custom expiry date" value={grantExpiry} onChange={setGrantExpiry} type="datetime-local" required /> : null}
        </div>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">Only active StudentProfiles can receive an administrative cohort seat. The backend checks capacity and writes an audit record. Membership can expire at the cohort end date, at a custom date, or never.</p>
        {students.isError ? <ErrorText>{students.error.message}</ErrorText> : null}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">Filter memberships
            <select className="h-9 rounded-lg border border-input bg-background px-2 text-xs text-foreground" value={memberStatus} onChange={(e) => { setMemberStatus(e.target.value); setMemberPage(1); }}><option value="">All statuses</option>{(["ACTIVE", "SUSPENDED", "EXPIRED", "REMOVED", "COMPLETED"] as MemberStatus[]).map((status) => <option key={status} value={status}>{status.toLowerCase()}</option>)}</select>
          </label>
          <button className={buttonClass} type="button" onClick={() => void members.refetch()} disabled={members.isFetching}>Refresh members</button>
        </div>
        {members.isPending ? <EmptyText>Loading memberships…</EmptyText> : members.isError ? <ErrorText>{members.error.message}</ErrorText> : members.data?.rows.length ? <div className="mt-2 divide-y divide-border">{members.data.rows.map((member) => {
          const nextReason = memberReason[member.id] ?? "";
          return <div key={member.id} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,auto)]">
            <div className="min-w-0"><p className="text-sm font-semibold">{member.student.user.name ?? "Unnamed student"}</p><p className="mt-0.5 break-all text-xs text-muted-foreground">{member.student.user.email} · {member.source.toLowerCase()} · joined {formatDate(member.joinedAt)}</p><p className="mt-1 text-xs text-muted-foreground">Status: {member.status.toLowerCase()} · Expires: {formatDate(member.expiresAt)}{member.leftAt ? ` · Left: ${formatDate(member.leftAt)}` : ""}</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <input className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-xs sm:w-44 sm:flex-none" aria-label={`Reason for membership action on ${member.student.user.name ?? member.student.user.email}`} placeholder="Reason (optional)" value={nextReason} onChange={(e) => setMemberReason((state) => ({ ...state, [member.id]: e.target.value }))} />
              {member.status === "ACTIVE" ? <button className={buttonClass} type="button" disabled={changeMember.isPending} onClick={() => changeMember.mutate({ id: member.id, action: "suspend", reason: nextReason })}>Suspend</button> : null}
              {["SUSPENDED", "EXPIRED", "REMOVED"].includes(member.status) ? <button className={buttonClass} type="button" disabled={changeMember.isPending} onClick={() => changeMember.mutate({ id: member.id, action: "reactivate", reason: nextReason })}>Reactivate</button> : null}
              {["ACTIVE", "SUSPENDED", "EXPIRED"].includes(member.status) ? <button className={dangerClass} type="button" disabled={changeMember.isPending} onClick={() => { if (window.confirm(`Remove ${member.student.user.name ?? member.student.user.email} from this cohort?`)) changeMember.mutate({ id: member.id, action: "remove", reason: nextReason }); }}>Remove</button> : null}
              {member.status === "ACTIVE" || member.status === "SUSPENDED" ? <button className={buttonClass} type="button" disabled={changeMember.isPending} onClick={() => changeMember.mutate({ id: member.id, action: "complete", reason: nextReason })}>Mark complete</button> : null}
            </div>
          </div>;
        })}</div> : <EmptyText>No memberships match this filter.</EmptyText>}
        {members.data && members.data.pages > 1 ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"><p className="text-xs text-muted-foreground">Page {members.data.page} of {members.data.pages} · {members.data.total} memberships</p><div className="flex gap-2"><button className={buttonClass} type="button" disabled={memberPage <= 1 || members.isFetching} onClick={() => setMemberPage((page) => Math.max(1, page - 1))}>Previous</button><button className={buttonClass} type="button" disabled={!members.data.hasMore || members.isFetching} onClick={() => setMemberPage((page) => page + 1)}>Next</button></div></div> : null}
      </Panel>
    </div>
  );
}
