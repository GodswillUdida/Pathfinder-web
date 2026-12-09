"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpen, Clock3, GraduationCap } from "lucide-react";
import { programApi } from "@/features/catalog/api";
import type { ProgramPublicDetail } from "@/types/catalog";

function durationLabel(seconds: number): string {
  if (!seconds) return "Self-paced";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours && minutes) return hours + "h " + minutes + "m";
  if (hours) return hours + "h";
  return minutes + "m";
}

function ProgramUnavailable() {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="pf-eyebrow">Programme unavailable</p>
      <h1 className="mt-3 font-display text-title font-semibold">This programme isn’t available.</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">It may have been unpublished or the link may be incorrect.</p>
      <Link href="/programs" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="size-4" /> Browse programmes</Link>
    </div>
  );
}

export function ProgramDetailView({ slug }: { slug: string }) {
  const query = useQuery({
    queryKey: ["catalog", "program", slug],
    queryFn: () => programApi.getBySlug(slug),
    staleTime: 60_000,
    retry: (count, error) => count < 2 && !(error instanceof Error && /404|not found/i.test(error.message)),
  });

  if (query.isPending) {
    return <div className="mx-auto max-w-5xl animate-pulse py-16" aria-label="Loading programme"><div className="h-3 w-28 rounded bg-secondary" /><div className="mt-6 h-12 max-w-xl rounded bg-secondary" /><div className="mt-4 h-4 max-w-2xl rounded bg-secondary" /><div className="mt-12 h-64 rounded-2xl bg-secondary" /></div>;
  }

  if (query.isError) {
    const error = query.error as { status?: number; message?: string };
    if (error.status === 404 || error.message?.toLowerCase().includes("not found")) return <ProgramUnavailable />;
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">We couldn’t load this programme.</h1><p className="mt-3 text-sm text-muted-foreground">Check your connection and try again.</p><button type="button" onClick={() => void query.refetch()} className="mt-6 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Try again</button></div>;
  }

  const program = query.data?.data as ProgramPublicDetail | undefined;
  if (!program || program.status !== "PUBLISHED") return <ProgramUnavailable />;

  const courses = program.courses.filter(({ course }) => course.status === "PUBLISHED");

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/programs" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="size-4" /> All programmes</Link>
      <header className="mt-8 grid gap-8 border-b border-border pb-12 md:grid-cols-[minmax(0,1fr)_minmax(260px,0.72fr)] md:items-center">
        <div>
          <p className="pf-eyebrow">Accountant Pathfinder · Learning pathway</p>
          <h1 className="mt-4 max-w-3xl font-display text-display font-semibold tracking-tight">{program.title}</h1>
          <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-8 text-muted-foreground">{program.description}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2"><BookOpen className="size-4" />{courses.length} {courses.length === 1 ? "course" : "courses"} shown</span>
            <span className="inline-flex items-center gap-2"><GraduationCap className="size-4" />Structured learning</span>
          </div>
          <div className="mt-8">
            <Link
              href={"/apply?programId=" + encodeURIComponent(program.id)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Apply to this programme <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-secondary">
          {program.image ? <Image src={program.image} alt="" fill sizes="(max-width: 768px) 100vw, 40vw" unoptimized className="object-cover" /> : <div className="absolute inset-0 grid place-items-center text-brand-600"><GraduationCap className="size-16" strokeWidth={1.2} /></div>}
        </div>
      </header>

      <section className="pt-12">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><p className="pf-eyebrow">Programme curriculum</p><h2 className="mt-2 font-display text-title font-semibold">Courses in this pathway</h2></div>
          <p className="text-sm text-muted-foreground">Courses are presented in their programme order.</p>
        </div>
        {courses.length ? (
          <ol className="mt-7 divide-y divide-border border-y border-border">
            {courses.map(({ position, course }) => {
              const pricing = course.pricings[0];
              const price = pricing ? (pricing.isFree ? "Free" : new Intl.NumberFormat("en-NG", { style: "currency", currency: pricing.currency, maximumFractionDigits: 0 }).format(Number(pricing.price))) : "View pricing";
              return (
                <li key={course.id} className="grid gap-5 py-6 sm:grid-cols-[40px_minmax(0,1fr)_auto] sm:items-center">
                  <span className="font-mono text-sm text-muted-foreground">{String(position + 1).padStart(2, "0")}</span>
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative hidden size-20 shrink-0 overflow-hidden rounded-lg bg-secondary sm:block">
                      {course.thumbnail ? <Image src={course.thumbnail} alt="" fill sizes="80px" unoptimized className="object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground"><BookOpen className="size-6" /></div>}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold tracking-tight">{course.title}</h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{course.level.toLowerCase()}</span><span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{durationLabel(course.totalDurationSeconds)}</span></div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="text-sm font-semibold">{price}</span>
                    <Link href={"/courses/" + course.slug} aria-label={"View " + course.title} className="inline-flex size-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted"><ArrowRight className="size-4" /></Link>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : <div className="mt-7 border-y border-border py-12 text-center text-sm text-muted-foreground">There are no published courses in this programme yet.</div>}
      </section>
    </div>
  );
}
