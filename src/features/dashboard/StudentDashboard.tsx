"use client";
// src/features/dashboard/StudentDashboard.tsx
// Premium learner dashboard — token-first, state-aware, content-first.
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Compass,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { useAuth } from "@/context/AuthContext";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import type { EnrollmentListItem } from "@/types/domain";
import {
  ActionTile,
  Panel,
  PageHeader,
  ProgressRing,
  Reveal,
  Stat,
} from "./parts";

// The dedicated course player is the primary destination for active enrollments.
const courseHref = (slug: string) => `/learn/${slug}`;

const EXPIRY_WARN_DAYS = 14;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Whole calendar days remaining until expiresAt. Negative if already past. */
function daysUntilExpiry(expiresAt: string): number {
  const end = new Date(expiresAt).getTime();
  if (Number.isNaN(end)) return Number.POSITIVE_INFINITY;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.ceil((end - Date.now()) / msPerDay);
}

function isAccessStillValid(e: EnrollmentListItem): boolean {
  if (!e.hasAccess) return false;
  if (!e.expiresAt) return true; // lifetime
  return daysUntilExpiry(e.expiresAt) > 0;
}

function expiryLabel(expiresAt: string): string | null {
  const days = daysUntilExpiry(expiresAt);
  if (days <= 0 || days > EXPIRY_WARN_DAYS) return null;
  if (days === 1) return "Access ends tomorrow";
  return `Access ends in ${days} days`;
}

function Thumb({
  e,
  className,
}: {
  e: EnrollmentListItem;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-secondary ${className ?? ""}`}>
      {e.course.thumbnail ? (
        <Image
          src={e.course.thumbnail}
          alt=""
          fill
          sizes="(min-width:1024px) 360px, 100vw"
          unoptimized
          className="object-cover"
        />
      ) : (
        <div className="grid size-full place-items-center text-muted-foreground">
          <BookOpen className="size-6" />
        </div>
      )}
    </div>
  );
}

function ExpiryBadge({ expiresAt }: { expiresAt: string }) {
  const label = expiryLabel(expiresAt);
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/15 px-2.5 py-0.5 text-xs font-medium text-warning-foreground">
      <Clock className="size-3 shrink-0" aria-hidden />
      {label}
    </span>
  );
}

function Skeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-6" aria-busy="true">
      <div className="space-y-2">
        <div className="h-3 w-20 rounded bg-secondary" />
        <div className="h-8 w-64 max-w-full rounded-lg bg-secondary" />
        <div className="h-4 w-80 max-w-full rounded bg-secondary" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="h-56 rounded-2xl bg-secondary" />
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="h-24 rounded-xl bg-secondary" />
          ))}
        </div>
      </div>
    </div>
  );
}

function contextualDescription(
  live: number,
  done: number,
  hasResume: boolean,
): string {
  if (hasResume) return "Pick up where you left off — your next step is ready.";
  if (live === 0 && done === 0)
    return "Browse the catalogue and enrol in a course to begin learning.";
  if (live === 0 && done > 0)
    return "You’ve completed your current courses. Explore the next pathway when you’re ready.";
  return "Your enrolled courses and progress live here.";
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
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="font-display text-title font-semibold tracking-tight">
          We couldn’t load your dashboard.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Check your connection and try again.
        </p>
        <Button className="mt-6" onClick={() => void q.refetch()}>
          <RefreshCw className="size-4" /> Try again
        </Button>
      </div>
    );
  }

  const all = q.data.data ?? [];
  // Active = hasAccess, not completed, and expiresAt not in the past.
  const live = all.filter(
    (e) => isAccessStillValid(e) && !e.completedAt,
  );
  const done = all.filter((e) => e.completedAt);
  // Resume the active course with the highest progress.
  const resume = [...live].sort(
    (a, b) => b.progressPercentage - a.progressPercentage,
  )[0];
  const rest = live.filter((e) => e.id !== resume?.id).slice(0, 4);
  const avg = live.length
    ? Math.round(
        live.reduce((s, e) => s + e.progressPercentage, 0) / live.length,
      )
    : 0;

  const isEmpty = live.length === 0 && done.length === 0;
  const showMetrics = live.length > 0 || done.length > 0;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <Reveal>
        <PageHeader
          eyebrow="Learning"
          title={
            <>
              {greeting()}, <span className="text-foreground">{first}</span>.
            </>
          }
          description={contextualDescription(
            live.length,
            done.length,
            !!resume,
          )}
          actions={
            <Link
              href="/dashboard/explore"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground outline-none transition-all hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
            >
              <Compass className="size-4" /> Explore courses
            </Link>
          }
        />
      </Reveal>

      {/* Primary learning surface */}
      <div
        className={
          showMetrics
            ? "grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
            : "grid gap-4"
        }
      >
        <Reveal i={1}>
          {resume ? (
            <Link
              href={courseHref(resume.course.slug)}
              className="group grid h-full overflow-hidden rounded-2xl border border-border bg-card outline-none transition-all hover:border-ring/40 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
            >
              <Thumb
                e={resume}
                className="aspect-[16/10] sm:aspect-auto sm:min-h-[13.5rem]"
              />
              <div className="flex flex-col justify-between gap-5 p-[clamp(1rem,2vw,1.35rem)]">
                <div>
                  <p className="pf-eyebrow">Continue learning</p>
                  <h2 className="mt-2 font-display text-[clamp(1.05rem,0.95rem+0.45vw,1.25rem)] font-semibold tracking-tight text-foreground">
                    {resume.course.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {resume.pricing?.name && (
                      <p className="text-xs text-muted-foreground">
                        {resume.pricing.name}
                      </p>
                    )}
                    {resume.expiresAt && (
                      <ExpiryBadge expiresAt={resume.expiresAt} />
                    )}
                  </div>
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
            <Panel className="flex min-h-[13.5rem] flex-col items-center justify-center text-center">
              <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
                <BookOpen className="size-5" />
              </span>
              <h2 className="mt-4 font-display text-[clamp(1.05rem,0.95rem+0.4vw,1.2rem)] font-semibold tracking-tight text-foreground">
                {done.length > 0
                  ? "You’ve finished your current courses."
                  : "Your learning starts here."}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {done.length > 0
                  ? "Find your next certification pathway when you’re ready."
                  : "Courses you purchase or are assigned appear here once access is active."}
              </p>
              <Link
                href="/dashboard/explore"
                className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-transform hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
              >
                Browse courses <ArrowRight className="size-4" />
              </Link>
            </Panel>
          )}
        </Reveal>

        {showMetrics && (
          <Reveal i={2} className="grid grid-cols-2 gap-3 content-start">
            {live.length > 0 && (
              <Stat
                label="Active"
                value={String(live.length)}
                hint="with access"
              />
            )}
            {done.length > 0 && (
              <Stat
                label="Completed"
                value={String(done.length)}
                hint="courses"
              />
            )}
            {live.length > 0 && (
              <Stat
                label="Avg. progress"
                value={`${avg}%`}
                hint="across active"
              />
            )}
            {all.length > live.length + done.length && (
              <Stat label="Total enrolled" value={String(all.length)} />
            )}
            {live.length === 0 && done.length > 0 && (
              <Stat
                label="Next step"
                value="Explore"
                hint="find a new course"
              />
            )}
          </Reveal>
        )}
      </div>

      {/* Also in progress */}
      {rest.length > 0 && (
        <Reveal i={3}>
          <Panel
            title="Also in progress"
            action={
              <Link
                href="/my-learning"
                className="text-sm font-semibold text-primary hover:underline"
              >
                All learning
              </Link>
            }
          >
            <ul className="divide-y divide-border">
              {rest.map((e) => (
                <li key={e.id}>
                  <Link
                    href={courseHref(e.course.slug)}
                    className="group flex items-center gap-3.5 rounded-lg py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Thumb
                      e={e}
                      className="aspect-[4/3] w-14 shrink-0 rounded-lg sm:w-16"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                        {e.course.title}
                      </p>
                      {e.expiresAt && expiryLabel(e.expiresAt) && (
                        <p className="mt-0.5 text-xs text-warning-foreground">
                          {expiryLabel(e.expiresAt)}
                        </p>
                      )}
                      <div
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
                        role="progressbar"
                        aria-label={`${e.course.title} progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(e.progressPercentage)}
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-[width] duration-700"
                          style={{
                            width: `${Math.min(100, e.progressPercentage)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {Math.round(e.progressPercentage)}%
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Reveal>
      )}

      {/* Completed — always visible when the learner has completions */}
      {done.length > 0 && (
        <Reveal i={4}>
          <Panel
            title="Completed"
            action={
              <Link
                href="/my-learning"
                className="text-sm font-semibold text-primary hover:underline"
              >
                View all
              </Link>
            }
          >
            <ul className="grid gap-2 sm:grid-cols-2">
              {done.slice(0, 4).map((e) => (
                <li key={e.id}>
                  <Link
                    href={courseHref(e.course.slug)}
                    className="group flex items-center gap-3 rounded-lg border border-border/60 bg-secondary/40 px-3 py-2.5 outline-none transition-colors hover:border-ring/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Thumb
                      e={e}
                      className="aspect-square w-10 shrink-0 rounded-md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                        {e.course.title}
                      </p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                    <Award
                      className="size-4 shrink-0 text-brand-amber"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Reveal>
      )}

      {/* Quick actions — only ready destinations */}
      <Reveal i={5} className="grid grid-cols-2 gap-3 sm:max-w-md">
        <ActionTile
          href="/my-learning"
          label="My learning"
          hint="All courses"
          icon={BookOpen}
        />
        <ActionTile
          href="/dashboard/explore"
          label="Explore"
          hint="Find a course"
          icon={Compass}
        />
      </Reveal>

      {isEmpty && (
        <Reveal i={6}>
          <p className="text-center text-xs text-muted-foreground">
            Pathfinder is built for serious accounting education — start with a
            course that matches your level.
          </p>
        </Reveal>
      )}
    </div>
  );
}
