"use client";

import Image from "next/image";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Clock3, GraduationCap, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import type { EnrollmentListItem } from "@/features/learning/enrollment-api";
import { useAuth } from "@/context/AuthContext";

const PAGE_SIZE = 20;

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value));
}

function CourseRow({ enrollment }: { enrollment: EnrollmentListItem }) {
  const course = enrollment.course;
  return (
    <article className="grid gap-4 border-b border-border py-5 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-secondary sm:w-[88px]">
        {course.thumbnail ? <Image src={course.thumbnail} alt="" fill sizes="88px" unoptimized className="object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground"><BookOpen className="size-6" /></div>}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-base font-semibold tracking-tight">{course.title}</h2>
          <span className={enrollment.hasAccess ? "rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success" : "rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"}>
            {enrollment.hasAccess ? "Access active" : "Access unavailable"}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><GraduationCap className="size-3.5" />{enrollment.pricing?.name || "Course access"}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{enrollment.expiresAt ? (new Date(enrollment.expiresAt).getTime() < Date.now() ? "Expired on " : "Access until ") + dateLabel(enrollment.expiresAt) : "No expiry date"}</span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <span className="text-xs text-muted-foreground">Added {dateLabel(enrollment.startedAt)}</span>
        <Link href={"/courses/" + course.slug} aria-label={"View " + course.title} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted"><ArrowRight className="size-4" /></Link>
      </div>
    </article>
  );
}

export function MyLearningDashboard() {
  const { user, isAuthenticated, hydrated } = useAuth();
  const query = useInfiniteQuery({
    queryKey: ["learner", "enrollments", user?.id],
    queryFn: ({ pageParam }) => enrollmentApi.listMine({ limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.meta.hasMore ? lastPage.meta.offset + lastPage.meta.limit : undefined,
    enabled: hydrated && isAuthenticated,
    staleTime: 30_000,
  });

  if (!hydrated) return <div className="mx-auto max-w-5xl animate-pulse py-16"><div className="h-3 w-24 rounded bg-secondary" /><div className="mt-4 h-10 w-64 rounded bg-secondary" /><div className="mt-10 h-24 rounded-xl bg-secondary" /></div>;

  if (!isAuthenticated) {
    return <div className="mx-auto max-w-xl py-20 text-center"><p className="pf-eyebrow">Learner workspace</p><h1 className="mt-3 font-display text-title font-semibold">Sign in to view your learning.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your purchased and assigned course access is linked to your Pathfinder account.</p><Link href="/login?next=%2Fdashboard" className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Sign in</Link></div>;
  }

  if (query.isPending) return <div className="mx-auto max-w-5xl animate-pulse py-16"><div className="h-3 w-24 rounded bg-secondary" /><div className="mt-4 h-10 w-64 rounded bg-secondary" /><div className="mt-10 space-y-4">{[0, 1, 2].map((key) => <div key={key} className="h-28 rounded-xl bg-secondary" />)}</div></div>;

  if (query.isError) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">We couldn’t load your courses.</h1><p className="mt-3 text-sm text-muted-foreground">Check your connection and try again.</p><Button className="mt-6" onClick={() => void query.refetch()}><RefreshCw className="size-4" /> Try again</Button></div>;

  const enrollments = query.data.pages.flatMap((page) => page.data ?? []);
  const total = query.data.pages[0]?.meta.total ?? enrollments.length;

  return (
    <div className="mx-auto max-w-5xl">
      <header className="border-b border-border pb-7">
        <p className="pf-eyebrow">Learner workspace</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="font-display text-display font-semibold tracking-tight">My learning</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your course access, purchases and assigned learning in one place.</p></div>
          <Link href="/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Browse courses <ArrowRight className="size-4" /></Link>
        </div>
      </header>

      {enrollments.length === 0 ? (
        <div className="py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-muted-foreground"><BookOpen className="size-6" /></span><h2 className="mt-5 font-display text-title font-semibold">Your learning starts here.</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Once you purchase a course or receive an assignment, it will appear in this workspace.</p><Link href="/courses" className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Explore courses</Link></div>
      ) : (
        <section className="pt-8">
          <div className="flex items-center justify-between gap-4"><h2 className="font-display text-lg font-semibold">Your courses</h2><span className="text-xs text-muted-foreground">{enrollments.length} of {total} loaded</span></div>
          <div className="mt-2 border-t border-border">{enrollments.map((enrollment) => <CourseRow key={enrollment.id} enrollment={enrollment} />)}</div>
          {query.hasNextPage ? <div className="pt-7 text-center"><Button variant="outline" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage}>{query.isFetchingNextPage ? "Loading courses…" : "Load more courses"}</Button></div> : null}
        </section>
      )}
    </div>
  );
}
