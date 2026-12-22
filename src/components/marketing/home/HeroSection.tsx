// src/components/marketing/home/HeroSection.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { Section } from "@/components/ui cpoy 1/section";
import { HeroStage } from "./hero/HeroStage";

interface Track {
  id: string;
  code: string;
  name: string;
  format: string;
  outcome: string;
  href: string;
}

const TRACKS: Track[] = [
  {
    id: "ican",
    code: "01 / ICAN",
    name: "Chartered Qualification",
    format: "Foundation · Skills · Professional",
    outcome: "Full diet preparation with past-question clinics & mock exams.",
    href: "/programs/ican",
  },
  {
    id: "ats-1",
    code: "02 / ATS-1",
    name: "Accounting Technicians I",
    format: "In-Class & Live Stream",
    outcome: "Core bookkeeping, business law, and quantitative fundamentals.",
    href: "/programs/ats-1",
  },
  {
    id: "ats-2",
    code: "03 / ATS-2",
    name: "Accounting Technicians II",
    format: "In-Class & Live Stream",
    outcome: "Intermediate financial reporting, taxation, and audit principles.",
    href: "/programs/ats-2",
  },
  {
    id: "sage",
    code: "04 / SAGE",
    name: "SAGE 50 & Enterprise ERP",
    format: "Hands-On Lab",
    outcome: "Live ledger setup, VAT filing, payroll runs, and management reports.",
    href: "/programs/sage",
  },
  {
    id: "fin-acc",
    code: "05 / IFRS",
    name: "Financial Accounting",
    format: "Executive & Undergraduate",
    outcome: "Double-entry mastery through full IFRS statement preparation.",
    href: "/programs/financial-accounting",
  },
];

export function HeroSection() {
  const [activeId, setActiveId] = useState<string>("ican");
  const activeTrack = TRACKS.find((t) => t.id === activeId) ?? TRACKS[0];

  return (
    <Section
      surface="paper"
      labelledBy="hero-heading"
      className="relative overflow-hidden bg-background pt-10 pb-20 sm:pt-14 sm:pb-28"
    >
      <div className="page-container">
        {/* Top Metadata Strip — Minimal, sharp, zero clutter */}
        <div className="flex items-center justify-between border-b border-border pb-5">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Accountant Pathfinder
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Lagos · Live Virtual
          </span>
        </div>

        {/* Full-Width Editorial Display Statement */}
        <div className="mt-10 sm:mt-14">
          <h1
            id="hero-heading"
            className="max-w-5xl font-display text-display text-foreground"
          >
            Professional accounting training,{" "}
            <span className="text-(--pf-accent)">online or in class.</span>
          </h1>
        </div>

        {/* Asymmetric Split: Editorial Thesis & Interactive Pathway Selector + Stage */}
        <div className="mt-10 grid gap-12 border-t border-border pt-10 lg:mt-14 lg:grid-cols-12 lg:gap-10">
          {/* Left 5 Columns: Narrative + Interactive Pathway Index */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                Programmes and focused courses covering ICAN, ATS, SAGE, and Financial
                Accounting—built around a clear, disciplined route from fundamentals to
                professional confidence.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link href="/programs" className="pf-cta group">
                  Explore programmes
                  <ArrowUpRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden
                  />
                </Link>

                <Link
                  href="/timetable"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-(--pf-accent) hover:underline"
                >
                  Diet timetable
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>

            {/* Interactive Curriculum Index */}
            <div className="mt-12 border-t border-border pt-6">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <span>Select Track</span>
                <span className="tabular-nums">01 — 05</span>
              </div>

              <div role="group" aria-label="Select an accounting programme" className="divide-y divide-border border-y border-border">
                {TRACKS.map((track) => {
                  const isActive = track.id === activeId;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveId(track.id)}
                      className={`group flex w-full items-center justify-between py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                        isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <div className="flex items-baseline gap-4">
                        <span
                          className={`font-mono text-xs tabular-nums transition-colors ${
                            isActive ? "font-semibold text-(--pf-accent)" : "text-muted-foreground/70"
                          }`}
                        >
                          {track.code}
                        </span>
                        <span className="text-sm font-medium sm:text-base">{track.name}</span>
                      </div>

                      <span
                        className={`font-mono text-[11px] transition-all ${
                          isActive
                            ? "translate-x-0 text-(--pf-accent) opacity-100"
                            : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"
                        }`}
                      >
                        ACTIVE
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Track Brief */}
              <div className="mt-4 flex items-start justify-between gap-4 rounded-md bg-muted/50 p-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-(--pf-accent)">
                    {activeTrack.format}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {activeTrack.outcome}
                  </p>
                </div>
                <Link
                  href={activeTrack.href}
                  aria-label={`View ${activeTrack.name} syllabus`}
                  className="mt-0.5 shrink-0 rounded-sm border border-border bg-card p-2 text-foreground transition-colors hover:border-(--pf-accent) hover:text-(--pf-accent)"
                >
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Framed Spatial Stage */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-lg border border-border bg-card p-3 sm:p-5">
              {/* Subtle architectural top bar inside frame */}
              <div className="mb-3 flex items-center justify-between border-b border-border pb-3 font-mono text-[11px] text-muted-foreground">
                <span>PATHFINDER // {activeTrack.name.toUpperCase()}</span>
                <span className="tabular-nums">ONLINE + IN-PERSON</span>
              </div>

              <HeroStage />
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
