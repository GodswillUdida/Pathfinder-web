"use client";
// src/features/dashboard/StudentDashboard.tsx
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Award, BookOpen, Compass, RefreshCw, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { enrollmentApi, type EnrollmentListItem } from "@/features/learning/enrollment-api";
import { ActionTile, Panel, PageHeader, ProgressRing, Reveal, Stat } from "./parts";

// Flip to `/learn/${slug}` once the course player route ships.
const courseHref = (slug: string) => `/dashboard/explore/${slug}`;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Thumb({ e, className }: { e: EnrollmentListItem; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-secondary ${className ?? ""}`}>
      {e.course.thumbnail ? (
        <Image src={e.course.thumbnail} alt="" fill sizes="(min-width:1024px) 360px, 100vw" unoptimized className="object-cover" />
      ) : (
        <div className="grid size-full place-items-center text-muted-foreground"><BookOpen className="size-6" /></div>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true">
      <div className="h-10 w-72 rounded-lg bg-secondary" />
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="h-64 rounded-2xl bg-secondary" />
        <div className="grid grid-cols-2 gap-4">{[0, 1, 2, 3].map((k) => <div key={k} className="h-28 rounded-2xl bg-secondary" />)}</div>
      </div>
    </div>
  );
}

export function StudentDashboard() {
  const { user, hydrated } = useAuth();
  const q = useQuery({
    queryKey: ["learner", "dashboard", user?.id],
    queryFn: () => enrollmentApi.listMine({ limit: 50, offset: 0 }),
    enabled: hydrated && !!user,
    staleTime: 30_000,
  });

  const first = user?.name?.split(" ")[0] ?? "there";
  if (!hydrated || q.isPending) return <Skeleton />;

  if (q.isError) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <h1 className="font-display text-title font-semibold">We couldn’t load your dashboard.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Check your connection and try again.</p>
        <Button className="mt-6" onClick={() => void q.refetch()}><RefreshCw className="size-4" /> Try again</Button>
      </div>
    );
  }

  const all = q.data.data ?? [];
  const live = all.filter((e) => e.hasAccess && !e.completedAt);
  const done = all.filter((e) => e.completedAt);
  // Resume the course with the most progress that isn't finished.
  const resume = [...live].sort((a, b) => b.progressPercentage - a.progressPercentage)[0];
  const rest = live.filter((e) => e.id !== resume?.id).slice(0, 4);
  const avg = live.length ? Math.round(live.reduce((s, e) => s + e.progressPercentage, 0) / live.length) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Learning"
          title={<>{greeting()}, <span className="text-gradient-brand">{first}</span>.</>}
          description={resume ? "Pick up where you left off." : "Your enrolled courses and progress will live here."}
          actions={<Link href="/dashboard/explore" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium outline-none transition-all hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"><Compass className="size-4" /> Explore courses</Link>}
        />
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Reveal i={1}>
          {resume ? (
            <Link
              href={courseHref(resume.course.slug)}
              className="group grid h-full overflow-hidden rounded-2xl border border-border bg-card outline-none transition-all hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
            >
              <Thumb e={resume} className="aspect-video sm:aspect-auto sm:min-h-56" />
              <div className="flex flex-col justify-between gap-6 p-[clamp(1rem,2vw,1.5rem)]">
                <div>
                  <p className="pf-eyebrow">Continue learning</p>
                  <h2 className="mt-2 font-display text-title font-semibold tracking-tight">{resume.course.title}</h2>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <ProgressRing value={resume.progressPercentage} />
                  <span className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform group-hover:translate-x-0.5">
                    Resume <ArrowRight className="size-4" />
                  </span>
                </div>
              </div>
            </Link>
          ) : (
            <Panel className="grid h-full place-items-center text-center">
              <div className="py-8">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-muted-foreground"><BookOpen className="size-6" /></span>
                <h2 className="mt-4 font-display text-title font-semibold">{done.length ? "You’ve finished your current courses." : "Your learning starts here."}</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                  {done.length ? "Find your next certification route." : "Courses you buy or are assigned appear here once access is active."}
                </p>
                <Link href="/dashboard/explore" className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Browse courses <ArrowRight className="size-4" /></Link>
              </div>
            </Panel>
          )}
        </Reveal>

        <Reveal i={2} className="grid grid-cols-2 gap-4">
          <Stat label="Active courses" value={String(live.length)} hint="with access" />
          <Stat label="Completed" value={String(done.length)} hint="courses" />
          <Stat label="Avg. progress" value={`${avg}%`} hint="across active" />
          <Stat label="Total enrolled" value={String(all.length)} />
        </Reveal>
      </div>

      {rest.length > 0 && (
        <Reveal i={3}>
          <Panel title="Also in progress" action={<Link href="/my-learning" className="text-sm font-semibold text-primary hover:underline">All learning</Link>}>
            <ul className="divide-y divide-border">
              {rest.map((e) => (
                <li key={e.id}>
                  <Link href={courseHref(e.course.slug)} className="group flex items-center gap-4 rounded-lg py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <Thumb e={e} className="aspect-[4/3] w-16 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold group-hover:text-primary">{e.course.title}</p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`${e.course.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(e.progressPercentage)}>
                        <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.min(100, e.progressPercentage)}%` }} />
                      </div>
                    </div>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">{Math.round(e.progressPercentage)}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Reveal>
      )}

      <Reveal i={4} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ActionTile href="/my-learning" label="My learning" hint="All courses" icon={BookOpen} />
        <ActionTile href="/certificates" label="Certificates" hint="Earned awards" icon={Award} ready={false} />
        <ActionTile href="/orders" label="Orders" hint="Receipts & status" icon={Receipt} ready={false} />
        <ActionTile href="/dashboard/explore" label="Explore" hint="Find a course" icon={Compass} />
      </Reveal>
    </div>
  );
}
