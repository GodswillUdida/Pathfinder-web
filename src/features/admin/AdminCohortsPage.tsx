"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Users } from "lucide-react";
import { PageHeader } from "@/features/dashboard/parts";
import { ActionButton, EmptyState, ErrorMessage, PaginationBar, Skeleton } from "@/features/admin/ui";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cohortFormSchema, type CohortFormValues } from "@/features/admin/schemas";
import {
  COHORTS_PAGE_SIZE, cohortKeys, deleteCohort, listCohorts, saveCohort, transitionCohort,
  type AdminCohort, type AdminCohortStatus, type CohortFilters,
} from "./adminCohortsClient";
import { CohortEditorSheet } from "./CohortEditorSheet";
import { CohortRow } from "./CohortRow";

const STATUS_OPTIONS: { value: AdminCohortStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "ACTIVE", label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ARCHIVED", label: "Archived" },
  { value: "CANCELLED", label: "Cancelled" },
];

function parseStatus(value: string | null): AdminCohortStatus | "" {
  return STATUS_OPTIONS.some((option) => option.value && option.value === value?.toUpperCase())
    ? (value?.toUpperCase() as AdminCohortStatus)
    : "";
}

export function AdminCohortsPage() {
  return <Suspense fallback={<CohortsFallback/>}><CohortsWorkspace/></Suspense>;
}

function CohortsFallback() {
  return <div className="mx-auto max-w-6xl space-y-6">
    <PageHeader eyebrow="Learning operations" title="Cohorts" description="Organise in-person and blended learning groups, teaching assignments and student access."/>
    <div className="rounded-lg border border-border bg-card p-4"><Skeleton className="h-10 w-full sm:w-96"/></div>
  </div>;
}

function CohortsWorkspace() {
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = parseStatus(params.get("status"));
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const urlSearch = params.get("q") ?? "";
  const [searchInput, setSearchInput] = useState(urlSearch);
  const search = useDebouncedValue(searchInput, 250).trim();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCohort | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const navigate = useCallback((patch: { status?: AdminCohortStatus | ""; page?: number; q?: string }, mode: "push" | "replace" = "push") => {
    const next = new URLSearchParams(params.toString());
    if (patch.status !== undefined) { if (patch.status) next.set("status", patch.status.toLowerCase()); else next.delete("status"); next.delete("page"); }
    if (patch.q !== undefined) { if (patch.q) next.set("q", patch.q); else next.delete("q"); next.delete("page"); }
    if (patch.page !== undefined) { if (patch.page > 1) next.set("page", String(patch.page)); else next.delete("page"); }
    const query = next.toString();
    router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  const lastUrlSearch = useRef(urlSearch);
  useEffect(() => {
    if (lastUrlSearch.current !== urlSearch) {
      lastUrlSearch.current = urlSearch;
      setSearchInput(urlSearch);
      return;
    }
    if (search !== urlSearch) navigate({ q: search }, "replace");
    // URL changes from browser history take precedence over stale debounced input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, urlSearch]);

  const filters = useMemo<CohortFilters>(() => ({ search, status, page }), [search, status, page]);
  const cohorts = useQuery({
    queryKey: cohortKeys.list(filters),
    queryFn: () => listCohorts(filters),
    placeholderData: keepPreviousData,
  });

  const save = useMutation({
    mutationFn: ({ id, values }: { id: string | null; values: CohortFormValues }) => {
      const parsed = cohortFormSchema.parse(values);
      return saveCohort(id, {
        name: parsed.name.trim(),
        ...(parsed.slug.trim() ? { slug: parsed.slug.trim() } : {}),
        description: parsed.description.trim() || null,
        centre: parsed.centre.trim() || null,
        startsAt: parsed.startsAt ? new Date(parsed.startsAt).toISOString() : null,
        endsAt: parsed.endsAt ? new Date(parsed.endsAt).toISOString() : null,
        capacity: parsed.capacity ? Number(parsed.capacity) : null,
      });
    },
    onSuccess: async (_data, variables) => {
      setEditorOpen(false); setEditing(null); setError("");
      setNotice(variables.id ? "Cohort changes saved." : "Draft cohort created.");
      await client.invalidateQueries({ queryKey: cohortKeys.all });
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : "Could not save cohort."),
  });

  const transition = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AdminCohortStatus }) => transitionCohort(id, status),
    onSuccess: async () => { setError(""); setNotice("Cohort status updated."); await client.invalidateQueries({ queryKey: cohortKeys.all }); },
    onError: (cause) => setError(cause instanceof Error ? cause.message : "Could not change cohort status."),
  });

  const remove = useMutation({
    mutationFn: deleteCohort,
    onSuccess: async () => { setError(""); setNotice("Cohort deleted. Its audit history is preserved."); await client.invalidateQueries({ queryKey: cohortKeys.all }); },
    onError: (cause) => setError(cause instanceof Error ? cause.message : "Could not delete cohort."),
  });

  const total = cohorts.data?.meta?.total;
  const pages = cohorts.data?.meta?.pages ?? 1;
  const hasMore = cohorts.data?.meta?.hasMore ?? page < pages;
  const items = cohorts.data?.items ?? [];
  const hasFilters = Boolean(search || status);
  const busy = save.isPending || transition.isPending || remove.isPending;

  function openCreate() { setEditing(null); setError(""); setEditorOpen(true); }
  function openEdit(cohort: AdminCohort) { setEditing(cohort); setError(""); setEditorOpen(true); }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Learning operations"
        title="Cohorts"
        description="Organise in-person and blended learning groups, teaching assignments and student access."
        actions={<button type="button" onClick={openCreate} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"><Plus className="size-4" aria-hidden/>New cohort</button>}
      />

      {notice ? <div role="status" className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm"><p>{notice}</p><ActionButton onClick={() => setNotice("")}>Dismiss</ActionButton></div> : null}
      {error && !editorOpen ? <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><ErrorMessage message={error}/></div><ActionButton onClick={() => setError("")}>Dismiss</ActionButton></div> : null}

      <section aria-labelledby="cohort-register-heading" className="overflow-hidden rounded-lg border border-border bg-card">
        <h2 id="cohort-register-heading" className="sr-only">Cohort register</h2>
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden/>
              <input type="search" maxLength={100} aria-label="Search cohorts" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, slug or centre" className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"/>
            </div>
            <div role="group" aria-label="Filter cohorts by status" className="flex flex-wrap gap-1 rounded-md border border-border bg-muted/30 p-1">
              {STATUS_OPTIONS.map((option) => <button key={option.value || "all"} type="button" aria-pressed={status === option.value} onClick={() => navigate({ status: option.value })} className={`min-h-8 rounded px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${status === option.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{option.label}</button>)}
            </div>
          </div>
          <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">{cohorts.isFetching && cohorts.data ? "Updating…" : total !== undefined ? `${total.toLocaleString("en-NG")} cohorts` : ""}</p>
        </div>

        {cohorts.isPending ? <div aria-label="Loading cohorts" className="divide-y divide-border">{Array.from({length:5},(_,i)=><div key={i} className="flex gap-4 px-5 py-5"><Skeleton className="h-10 w-10"/><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3"/><Skeleton className="h-3 w-2/3"/></div></div>)}</div>
        : cohorts.isError && !cohorts.data ? <div className="p-5"><ErrorMessage message={cohorts.error.message}/><ActionButton className="mt-3" onClick={() => void cohorts.refetch()}>Try again</ActionButton></div>
        : items.length ? <ul className={`divide-y divide-border ${cohorts.isPlaceholderData ? "opacity-60" : ""}`}>{items.map((cohort)=><CohortRow key={cohort.id} cohort={cohort} busy={busy} onEdit={()=>openEdit(cohort)} onTransition={(next)=>{setError("");setNotice("");transition.mutate({id:cohort.id,status:next});}} onDelete={()=>{if(window.confirm(`Delete cohort “${cohort.name}”? Its audit history will be preserved.`)){setError("");setNotice("");remove.mutate(cohort.id);}}}/>)}</ul>
        : <div className="flex flex-col items-center gap-3 px-6 py-14 text-center"><div className="flex size-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"><Users className="size-5" aria-hidden/></div><p className="text-sm font-semibold">{hasFilters ? "No cohorts match" : "No cohorts yet"}</p><p className="max-w-sm text-sm text-muted-foreground">{hasFilters ? "Try another search or status filter." : "Create a cohort to organise learners, instructors, course delivery and seat access."}</p>{hasFilters ? <ActionButton onClick={()=>{setSearchInput("");navigate({q:"",status:""});}}>Clear filters</ActionButton> : <ActionButton variant="primary" onClick={openCreate}>Create first cohort</ActionButton>}</div>}

        <div className="px-4 pb-4 sm:px-5">
          <PaginationBar offset={(page-1)*COHORTS_PAGE_SIZE} pageSize={COHORTS_PAGE_SIZE} total={total} hasMore={hasMore} isFetching={cohorts.isFetching} onPrev={()=>navigate({page:Math.max(1,page-1)})} onNext={()=>navigate({page:page+1})}/>
        </div>
      </section>

      <CohortEditorSheet open={editorOpen} cohort={editing} pending={save.isPending} error={error} onClose={()=>{setEditorOpen(false);setEditing(null);setError("");}} onSubmit={(values)=>{setError("");save.mutate({id:editing?.id??null,values});}}/>
    </div>
  );
}
