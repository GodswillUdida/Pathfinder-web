"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import type { EnrollmentListItem } from "@/features/learning/enrollment-api";
import { useAuth } from "@/context/AuthContext";

function DashboardCourse({ enrollment }: { enrollment: EnrollmentListItem }) {
  const progress = Math.min(100, Math.max(0, enrollment.progressPercentage));
  return (
    <article className="grid gap-4 border-b border-border py-5 sm:grid-cols-[72px_minmax(0,1fr)_auto] sm:items-center">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-secondary sm:w-[72px]">
        {enrollment.course.thumbnail ? <Image src={enrollment.course.thumbnail} alt="" fill sizes="72px" unoptimized className="object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground"><BookOpen className="size-5" /></div>}
      </div>
      <div className="min-w-0">
        <h3 className="font-display text-base font-semibold tracking-tight">{enrollment.course.title}</h3>
        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground"><span>{progress}% complete</span><span>{enrollment.completedAt ? "Completed" : progress > 0 ? "In progress" : "Not started"}</span></div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={enrollment.course.title + " progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div className="h-full rounded-full bg-primary" style={{ width: progress + "%" }} />
        </div>
      </div>
      <Link href={"/courses/" + enrollment.course.slug} className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Course details <ArrowRight className="size-4" /></Link>
    </article>
  );
}

export function LearnerDashboard() {
  const { isAuthenticated, hydrated } = useAuth();
  const query = useQuery({
    queryKey: ["learner", "dashboard-enrollments"],
    queryFn: () => enrollmentApi.listMine({ limit: 10, offset: 0 }),
    enabled: hydrated && isAuthenticated,
    staleTime: 30_000,
  });

  if (!hydrated) return <div className="mx-auto max-w-5xl animate-pulse py-16"><div className="h-3 w-24 rounded bg-secondary" /><div className="mt-4 h-10 w-64 rounded bg-secondary" /><div className="mt-10 h-32 rounded-xl bg-secondary" /></div>;

  if (!isAuthenticated) {
    return <div className="mx-auto max-w-xl py-20 text-center"><p className="pf-eyebrow">Learner workspace</p><h1 className="mt-3 font-display text-title font-semibold">Sign in to open your dashboard.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your purchased and assigned course entitlements are linked to your Pathfinder account.</p><Link href="/login?next=%2Fdashboard" className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Sign in</Link></div>;
  }

  if (query.isPending) return <div className="mx-auto max-w-5xl animate-pulse py-16"><div className="h-3 w-24 rounded bg-secondary" /><div className="mt-4 h-10 w-64 rounded bg-secondary" /><div className="mt-10 space-y-4">{[0, 1, 2].map((key) => <div key={key} className="h-24 rounded-xl bg-secondary" />)}</div></div>;

  if (query.isError) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">We couldn’t load your dashboard.</h1><p className="mt-3 text-sm text-muted-foreground">Check your connection and try again.</p><Button className="mt-6" onClick={() => void query.refetch()}><RefreshCw className="size-4" /> Try again</Button></div>;

  const enrollments = query.data.data ?? [];
  const active = enrollments.filter((enrollment) => enrollment.hasAccess && !enrollment.completedAt);
  const completed = enrollments.filter((enrollment) => enrollment.hasAccess && enrollment.completedAt);
  const preview = active.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="border-b border-border pb-7">
        <p className="pf-eyebrow">Learner workspace</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="font-display text-display font-semibold tracking-tight">Your dashboard</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">A current view of the course access and progress attached to your account.</p></div>
          <Link href="/my-learning" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">View all learning <ArrowRight className="size-4" /></Link>
        </div>
      </header>

      {preview.length ? (
        <section className="pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="pf-eyebrow">Pick up where you left off</p><h2 className="mt-2 font-display text-title font-semibold">Active course access</h2></div><Link href="/my-learning" className="text-sm font-semibold text-primary hover:underline">All courses</Link></div>
          <div className="mt-3 border-t border-border">{preview.map((enrollment) => <DashboardCourse key={enrollment.id} enrollment={enrollment} />)}</div>
        </section>
      ) : (
        <section className="border-b border-border py-16 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-muted-foreground"><BookOpen className="size-6" /></span>
          <h2 className="mt-5 font-display text-title font-semibold">{completed.length ? "You’ve completed your current courses." : "Your learning starts here."}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">{completed.length ? "Your completed course records are available in My Learning." : "Courses you purchase or are assigned will appear here once an active enrollment is created."}</p>
          <Link href={completed.length ? "/my-learning" : "/courses"} className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">{completed.length ? "View completed courses" : "Explore courses"} <ArrowRight className="size-4" /></Link>
        </section>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <p className="text-sm text-muted-foreground">{active.length} active course entitlements · {completed.length} completed</p>
        <Link href="/my-learning" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Manage learning progress <ArrowRight className="size-4" /></Link>
      </div>
    </div>
  );
}
