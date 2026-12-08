// src/components/marketing/home/PathwaysSection.tsx

"use client"

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronRight, Users } from "lucide-react";

const MotionLink = motion.create(Link);

export function PathwaysSection() {

  const reduce = useReducedMotion();
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
        initial: { opacity: 0, y: 28 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-60px" },
        transition: {
          type: "spring" as const,
          stiffness: 120,
          damping: 20,
          delay,
        },
      };

  return (
    <section data-surface="paper" data-sheet className="section-y">
      <div className="page-container">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <motion.p {...reveal(0.4)} className="pf-eyebrow mb-5">
              <i>01</i> Pathways
            </motion.p>
            <motion.h2
              {...reveal(0.6)}
              id="partners-heading"
              className="font-display text-headline font-bold tracking-tight text-foreground"
            >
              Choose the depth you{" "}
              <span className="text-brand-amber">need.</span>
            </motion.h2>
          </div>

          <MotionLink
            href="/programs"
            className="pf-link inline-flex items-center gap-1"
            whileHover="hover"
            whileTap={{ scale: 0.98 }}
          >
            <span>View all programs</span>
            <motion.span
              variants={{
                hover: { x: 4 },
              }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              <ChevronRight className="size-4" />
            </motion.span>
          </MotionLink>

        </div>


        {/* Asymmetric 7 / 5 bento */}
        <div className="mt-12 grid gap-5 md:grid-cols-12">

          <motion.a
            {...reveal(0.7)}
            href="/programs/cfa"
            className="group relative col-span-12 overflow-hidden rounded-2xl border border-border bg-[var(--brand-navy)] p-8 text-white transition-all duration-500 md:col-span-7 md:row-span-2 md:p-10"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklch,var(--brand-500)_35%,transparent),transparent_60%)] opacity-80 transition-opacity group-hover:opacity-100" />
            <div className="relative flex h-full flex-col justify-between gap-8">
              <div>
                <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
                  Flagship
                </span>
                <h3 className="mt-5 font-display text-3xl font-bold tracking-tight md:text-4xl">
                  CFA Pathway
                </h3>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/70">
                  Full curriculum coverage, live instructor sessions, and a
                  dedicated cohort of serious candidates.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--brand-amber)]">
                Explore pathway
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </div>
            {/* </Link> */}
          </motion.a>

          <motion.a
            {...reveal(0.8)}
            href="/programs/frm"
            className="group col-span-12 flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:border-brand-400 md:col-span-5"
          >
            <div>
              <div className="pf-tile">
                <BookOpen className="size-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-foreground">
                FRM Pathway
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Risk management depth with practical case work and exam-focused
                live reviews.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary">
              View details
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </motion.a>

          <motion.a
            {...reveal(1)}
            href="/cohorts"
            className="group col-span-12 flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:border-brand-400 md:col-span-5"
          >
            <div>
              <div className="pf-tile">
                <Users className="size-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-foreground">
                Live Cohorts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Time-bound batches with real accountability, peer discussion,
                and instructor office hours.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary">
              See open seats
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </motion.a>
        </div>
      </div>
    </section>
  );
}