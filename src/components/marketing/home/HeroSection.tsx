// src/components/marketing/home/HeroSection.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play, X } from "lucide-react";
import { Section } from "@/components/ui/section";
import { HeroStage } from "./hero/HeroStage";

const PROGRAMMES = [
  "ICAN",
  "ATS-1",
  "ATS-2",
  "SAGE",
  "Financial Accounting",
] as const;

export function HeroSection() {
  const [introOpen, setIntroOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (introOpen && !dialog.open) dialog.showModal();
    if (!introOpen && dialog.open) dialog.close();
  }, [introOpen]);

  return (
    <Section
      surface="paper"
      labelledBy="hero-heading"
      className="relative overflow-hidden bg-background py-10 sm:py-14 lg:py-16"
    >
      <div className="page-container">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="min-w-0">
            <p className="pf-eyebrow">
              <i>Accountant Pathfinder</i>
              Accounting education
            </p>

            <h1
              id="hero-heading"
              className="mt-5 max-w-[14ch] font-display text-display text-foreground text-balance"
            >
              Build practical confidence in{" "}
              <span className="text-(--pf-accent)">accounting.</span>
            </h1>

            <p className="mt-5 max-w-prose text-base leading-relaxed text-muted-foreground sm:text-lg">
              Structured programmes and focused courses for learners preparing
              for professional exams, strengthening core accounting skills, or
              building practical software knowledge.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/programs" className="pf-cta">
                Explore programmes
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>

              <button
                type="button"
                onClick={() => setIntroOpen(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Play className="size-4" aria-hidden />
                Watch introduction
              </button>
            </div>

            <div className="mt-9 border-t border-border pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Learning pathways
              </p>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Pathfinder programmes and courses">
                {PROGRAMMES.map((programme) => (
                  <li
                    key={programme}
                    className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                  >
                    {programme}
                  </li>
                ))}
              </ul>
              <Link
                href="/courses"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Browse individual courses
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>

          <div className="min-w-0">
            <HeroStage />
          </div>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="intro-dialog-title"
        onClose={() => setIntroOpen(false)}
        onCancel={() => setIntroOpen(false)}
        className="m-auto w-[min(92vw,42rem)] max-w-none rounded-lg border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-foreground/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Accountant Pathfinder
            </p>
            <h2 id="intro-dialog-title" className="mt-1 text-base font-semibold text-foreground">
              Introduction video
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIntroOpen(false)}
            aria-label="Close introduction"
            className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="p-5 sm:p-6">
          <div className="grid aspect-video place-items-center rounded-md border border-dashed border-border bg-muted/40 px-6 text-center">
            <div>
              <span className="mx-auto grid size-12 place-items-center rounded-full border border-border bg-card text-muted-foreground">
                <Play className="size-5" aria-hidden />
              </span>
              <p className="mt-4 text-sm font-semibold text-foreground">
                Pathfinder introduction coming soon
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                The official introduction video will be available here once the
                final media is ready.
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </Section>
  );
}
