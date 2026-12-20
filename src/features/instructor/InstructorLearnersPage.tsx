"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, GraduationCap, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorCohortList, fetchInstructorCohortStudents } from "./api";

type MemberStatus = "ALL" | "ACTIVE" | "SUSPENDED" | "EXPIRED" | "COMPLETED" | "REMOVED";

export function InstructorLearnersPage() {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const [selectedCohort, setSelectedCohort] = useState("");
  const [status, setStatus] = useState<MemberStatus>("ACTIVE");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const cohorts = useQuery({
    queryKey: ["instructor-cohort-list"],
    queryFn: () => fetchInstructorCohortList({ page: 1, limit: 100 }),
    staleTime: 60_000,
  });
  const cohortId = selectedCohort || cohorts.data?.data[0]?.id || "";
  const learners = useQuery({
    queryKey: ["instructor-learners", cohortId, status, search],
    queryFn: () => fetchInstructorCohortStudents(cohortId, {
      page: 1,
      limit: 100,
      ...(status === "ALL" ? {} : { status }),
      search,
    }),
    enabled: !!cohortId,
    staleTime: 30_000,
  });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  const activeCohort = cohorts.data?.data.find((cohort) => cohort.id === cohortId);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow={isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"}
          title="Learners"
          description={isAdmin
            ? "Find and review student memberships across every cohort."
            : "Review learners enrolled in cohorts assigned to you."}
        />
      </Reveal>

      {isAdmin && (
        <Reveal i={1}>
          <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
            <p className="text-muted-foreground">Administrator access includes all cohorts. Sensitive student and enrolment changes remain in their dedicated administrative workflows.</p>
          </div>
        </Reveal>
      )}

      <Reveal i={2}>
        <Panel title="Cohort learner directory" action={<span className="text-xs text-muted-foreground">{learners.data?.meta?.total ?? "—"} learners</span>}>
          {cohorts.isPending ? <div className="h-10 animate-pulse rounded-lg bg-secondary" /> : cohorts.isError ? (
            <div className="flex items-center gap-3"><p role="alert" className="flex-1 text-sm text-destructive">{cohorts.error instanceof Error ? cohorts.error.message : "Could not load cohorts."}</p><button type="button" onClick={() => void cohorts.refetch()} className="text-sm font-semibold text-primary hover:underline">Retry</button></div>
          ) : cohorts.data?.data.length ? (
            <>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Cohort
                  <select value={cohortId} onChange={(event) => setSelectedCohort(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {cohorts.data.data.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Membership status
                  <select value={status} onChange={(event) => setStatus(event.target.value as MemberStatus)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="EXPIRED">Expired</option><option value="COMPLETED">Completed</option><option value="REMOVED">Removed</option><option value="ALL">All statuses</option>
                  </select>
                </label>
              </div>
              {activeCohort && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{activeCohort._count.members} total memberships</span><span>{activeCohort._count.courses} courses</span>{activeCohort.centre && <span>{activeCohort.centre}</span>}</div>}
              <form onSubmit={submitSearch} className="mt-4 flex gap-2">
                <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden /><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name or email" aria-label="Search learners" className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
                <button type="submit" className="h-10 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Search</button>
              </form>
              <div className="mt-4">
                {learners.isPending ? <div className="h-32 animate-pulse rounded-xl bg-secondary" /> : learners.isError ? <div className="flex items-center gap-3"><CircleAlert className="size-4 text-destructive" aria-hidden /><p role="alert" className="text-sm text-destructive">{learners.error instanceof Error ? learners.error.message : "Could not load learners."}</p></div> : learners.data?.data.length ? (
                  <div className="overflow-x-auto"><table className="w-full min-w-[38rem] text-left text-sm"><thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground"><th className="pb-3 pr-3 font-medium">Learner</th><th className="pb-3 pr-3 font-medium">Student ID</th><th className="pb-3 pr-3 font-medium">Membership</th><th className="pb-3 font-medium">Joined</th></tr></thead><tbody className="divide-y divide-border">{learners.data.data.map((row) => <tr key={row.id}><td className="py-3 pr-3"><Link href={`/instructor/learners/${row.student.user.id}`} className="font-medium text-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{row.student.user.name || "Unnamed learner"}</Link><span className="block text-xs text-muted-foreground">{row.student.user.email}</span></td><td className="py-3 pr-3 text-xs text-muted-foreground">{row.student.studentCode || "—"}</td><td className="py-3 pr-3"><span className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{row.status.toLowerCase()}</span></td><td className="py-3 text-xs text-muted-foreground">{new Date(row.joinedAt).toLocaleDateString("en-NG")}</td></tr>)}</tbody></table></div>
                ) : <div className="grid place-items-center py-8 text-center"><Users className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No learners in this view</p><p className="mt-1 text-xs text-muted-foreground">Try another membership status or search term.</p></div>}
              </div>
            </>
          ) : <div className="grid place-items-center py-10 text-center"><GraduationCap className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No manageable cohorts</p><p className="mt-1 text-xs text-muted-foreground">Cohorts assigned to your workspace will appear here.</p></div>}
        </Panel>
      </Reveal>
    </div>
  );
}
