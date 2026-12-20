"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CircleAlert, GraduationCap, MapPin, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorCohortList } from "./api";

export function InstructorCohortsPage() {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const cohorts = useQuery({
    queryKey: ["instructor-cohort-list", search],
    queryFn: () => fetchInstructorCohortList({ page: 1, limit: 100, search }),
    staleTime: 30_000,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal><PageHeader eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"} title="Cohorts" description={isAdmin ? "Review every active and historical teaching cohort across Pathfinder." : "Review the cohorts currently assigned to your teaching role."} /></Reveal>
      {isAdmin && <Reveal i={1}><div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm"><ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden /><p className="text-muted-foreground">You have organisation-wide cohort visibility. Cohort creation and assignment changes remain in the Admin workspace.</p></div></Reveal>}
      <Reveal i={2}>
        <Panel title="Cohort directory" action={<span className="text-xs text-muted-foreground">{cohorts.data?.meta?.total ?? "—"} cohorts</span>}>
          <form onSubmit={submit} className="mb-4 flex gap-2"><label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden /><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search cohort or centre" aria-label="Search cohorts" className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label><button type="submit" className="h-10 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Search</button></form>
          {cohorts.isPending ? <div className="grid gap-3 sm:grid-cols-2">{[0,1,2,3].map((n) => <div key={n} className="h-32 animate-pulse rounded-xl bg-secondary" />)}</div> : cohorts.isError ? <div className="flex items-center gap-3"><CircleAlert className="size-4 text-destructive" aria-hidden /><p role="alert" className="flex-1 text-sm text-destructive">{cohorts.error instanceof Error ? cohorts.error.message : "Could not load cohorts."}</p><button type="button" onClick={() => void cohorts.refetch()} className="text-sm font-semibold text-primary hover:underline"><RefreshCw className="inline size-3.5" aria-hidden /> Retry</button></div> : cohorts.data?.data.length ? (
            <div className="grid gap-3 sm:grid-cols-2">{cohorts.data.data.map((cohort) => <Link key={cohort.id} href={`/instructor/cohorts/${cohort.id}`} className="group rounded-xl border border-border bg-card p-4 outline-none transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring"><div className="flex items-start justify-between gap-3"><span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Users className="size-[18px]" aria-hidden /></span><span className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{cohort.status.toLowerCase()}</span></div><h2 className="mt-4 text-sm font-semibold text-foreground group-hover:text-primary">{cohort.name}</h2><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><GraduationCap className="size-3.5" aria-hidden /> {cohort._count.members} learners</span><span>{cohort._count.courses} courses</span>{cohort.centre && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{cohort.centre}</span>}{cohort.startsAt && <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden />{new Date(cohort.startsAt).toLocaleDateString("en-NG")}</span>}</div></Link>)}</div>
          ) : <div className="grid place-items-center py-10 text-center"><Users className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No cohorts found</p><p className="mt-1 text-xs text-muted-foreground">{search ? "Try another search." : "Cohorts will appear when assigned to your workspace."}</p></div>}
        </Panel>
      </Reveal>
    </div>
  );
}
