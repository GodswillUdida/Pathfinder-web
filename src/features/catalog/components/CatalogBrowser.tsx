"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Search, GraduationCap, RefreshCw } from "lucide-react";
import { courseApi } from "@/lib/courses";
import { programApi } from "@/features/catalog/api";
import type { CourseCatalogItem } from "@/types/catalog";
import type { ProgramCatalogItem } from "@/types/catalog";

type CatalogKind = "programs" | "courses";

const currency = (amount: string | number, code: string) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(Number(amount));

function CatalogState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center border-y border-border px-6 py-16 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
        <BookOpen className="size-5" aria-hidden />
      </div>
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

function ProgramCard({ program }: { program: ProgramCatalogItem }) {
  return (
    <Link href={`/programs/${program.slug}`} className="group flex h-full flex-col border-b border-border py-6 transition-colors hover:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex items-start justify-between gap-4">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
          <GraduationCap className="size-5" aria-hidden />
        </span>
        <span className="text-xs text-muted-foreground">Learning pathway</span>
      </div>
      <h2 className="mt-6 font-display text-xl font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">{program.title}</h2>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{program.description}</p>
      <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">Explore programme <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
    </Link>
  );
}

function CourseCard({ course, href }: { course: CourseCatalogItem; href: string }) {
  const pricing = course.pricings.find((item) => item.isFree) ?? course.pricings[0];
  const priceLabel = pricing ? (pricing.isFree ? "Free" : currency(pricing.price, pricing.currency)) : "Pricing unavailable";

  return (
    <Link href={href} className="group flex h-full flex-col border-b border-border py-6 transition-colors hover:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-secondary">
        {course.thumbnail ? (
          <Image src={course.thumbnail} alt="" fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" unoptimized className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-brand-600"><BookOpen className="size-9" aria-hidden /></div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        <span>{course.level.toLowerCase()}</span>
        {course.programs[0] ? <><span aria-hidden>·</span><span>{course.programs[0].program.title}</span></> : null}
      </div>
      <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">{course.title}</h2>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{course.description}</p>
      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <span className="text-sm font-semibold text-foreground">{priceLabel}</span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">View course <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
      </div>
    </Link>
  );
}

export function CatalogBrowser({ kind, basePath }: { kind: CatalogKind; basePath?: string }) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const isPrograms = kind === "programs";

  const programsQuery = useQuery({
    queryKey: ["catalog", "programs", deferredSearch],
    queryFn: () => programApi.list({ search: deferredSearch, perPage: 24 }),
    enabled: isPrograms,
    staleTime: 60_000,
  });

  const coursesQuery = useQuery({
    queryKey: ["catalog", "courses", deferredSearch],
    queryFn: () => courseApi.list({ page: 1, perPage: 24, search: deferredSearch, status: "PUBLISHED" }),
    enabled: !isPrograms,
    staleTime: 60_000,
  });

  const isPending = isPrograms ? programsQuery.isPending : coursesQuery.isPending;
  const isError = isPrograms ? programsQuery.isError : coursesQuery.isError;
  const programs = programsQuery.data?.data ?? [];
  const courses = coursesQuery.data?.data ?? [];
  const hasResults = isPrograms ? programs.length > 0 : courses.length > 0;

  return (
    <div>
      <div className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="pf-eyebrow">{isPrograms ? "Learning pathways" : "Course catalogue"}</p>
          <h1 className="mt-3 font-display text-headline font-semibold tracking-tight">{isPrograms ? "Find your programme." : "Build your next skill."}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{isPrograms ? "Explore structured accounting and professional learning pathways from Accountant Pathfinder." : "Browse focused courses, compare access options and choose what to learn next."}</p>
        </div>
        <label className="relative block w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <span className="sr-only">Search {kind}</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isPrograms ? "Search programmes" : "Search courses"} className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
      </div>

      {isPending ? (
        <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading catalogue">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="animate-pulse border-b border-border py-6"><div className="aspect-[16/9] rounded-xl bg-secondary" /><div className="mt-5 h-4 w-2/3 rounded bg-secondary" /><div className="mt-3 h-3 w-full rounded bg-secondary" /><div className="mt-2 h-3 w-4/5 rounded bg-secondary" /></div>)}
        </div>
      ) : isError ? (
        <CatalogState title="We couldn't load the catalogue" description="The catalogue service did not respond. Check your connection and try again." action={<button type="button" onClick={() => void (isPrograms ? programsQuery.refetch() : coursesQuery.refetch())} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"><RefreshCw className="size-4" aria-hidden /> Try again</button>} />
      ) : hasResults ? (
        <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
          {isPrograms ? programs.map((program) => <ProgramCard key={program.id} program={program} />) : courses.map((course) => <CourseCard key={course.id} course={course} href={basePath ? `${basePath}/${course.slug}` : `/courses/${course.slug}`} />)}
        </div>
      ) : (
        <CatalogState title={deferredSearch ? "No matching results" : "Nothing published yet"} description={deferredSearch ? "Try a different search term." : "There are no published items available right now. Please check back soon."} />
      )}
    </div>
  );
}
