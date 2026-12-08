// src/app/(public)/about/page.tsx
"use client";

import {
  Target,
  Users,
  Award,
  TrendingUp,
  Globe,
  Shield,
  Lightbulb,
  Briefcase,
  TargetIcon,
  BookMarked,
  Users2,
  Cpu,
  Database,
  BookCheck,
  HeartHandshake,
  Globe2,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, useEffect, useRef, memo } from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

interface Stat {
  label: string;
  value: string;
  icon: LucideIcon;
  suffix?: string;
}

interface CoreValue {
  title: string;
  description: string;
  icon: LucideIcon;
}

interface Strength {
  title: string;
  description: string;
  icon: LucideIcon;
}

interface Tab {
  id: string;
  label: string;
}

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const STATS: Stat[] = [
  { label: "Active Learners", value: "10000", icon: Users, suffix: "+" },
  { label: "Certified Graduates", value: "8500", icon: Award, suffix: "+" },
  { label: "Course Completion", value: "98", icon: TrendingUp, suffix: "%" },
  { label: "Countries Reached", value: "5", icon: Globe, suffix: "+" },
];

const CORE_VALUES: CoreValue[] = [
  {
    title: "Integrity",
    description:
      "Upholding the highest standards of ethical conduct in all academic and professional engagements.",
    icon: Shield,
  },
  {
    title: "Innovation",
    description:
      "Promoting continuous improvement, digital transformation, and creative thinking in education delivery.",
    icon: Lightbulb,
  },
  {
    title: "Excellence",
    description:
      "Striving for exceptional outcomes in teaching, research, and professional consultancy services.",
    icon: Award,
  },
  {
    title: "Professionalism",
    description:
      "Maintaining discipline, respect, and quality assurance in all learning and work processes.",
    icon: Briefcase,
  },
  {
    title: "Impact",
    description:
      "Focusing on results that transform lives, organizations, and societies through practical education.",
    icon: TargetIcon,
  },
];

const UNIQUE_STRENGTHS: Strength[] = [
  {
    title: "Dual Service Model",
    description: "Through PCOMA, we deliver academic and professional training.",
    icon: Database,
  },
  {
    title: "Elite Faculty Team",
    description:
      "Industry veterans and academic experts with real-world professional experience.",
    icon: Users2,
  },
  {
    title: "Outstanding Exam Success Rates",
    description:
      "Consistent high pass rates for global professional certifications.",
    icon: BookCheck,
  },
  {
    title: "Premium Learning Experience",
    description:
      "State-of-the-art digital tools and platforms enhancing the learning experience.",
    icon: Cpu,
  },
  {
    title: "Job Readiness & Placement",
    description:
      "We design each course to ensure immediate applicability and job readiness.",
    icon: HeartHandshake,
  },
  {
    title: "Global Relevance",
    description:
      "Curriculum includes international taxation, IFRS, forensic accounting, and financial modeling.",
    icon: Globe2,
  },
  {
    title: "Flexibility and Access",
    description:
      "Hybrid learning model combining physical and virtual education for professionals worldwide.",
    icon: Globe,
  },
];

const CORE_OBJECTIVES = [
  "Bridge the persistent gap between academic theory and real-world application in finance, management, and technology",
  "Develop and deliver premium diploma and professional programs that meet current industry demands",
  "Provide highly effective preparatory lectures for global certifications including ICAN, ACCA, CIMA, CITN, IBAKM, and others",
  "Offer practical consultancy and training services to businesses through Accountants Pathfinder",
  "Integrate technology, data analytics, and applied research into traditional accounting and management education",
  "Build a global network of competent professionals equipped for both national and international roles",
];

const PROFESSIONAL_CERTIFICATIONS = [
  "ICAN (Institute of Chartered Accountants of Nigeria)",
  "ACCA (Association of Chartered Certified Accountants)",
  "CIMA (Chartered Institute of Management Accountants)",
  "CITN (Chartered Institute of Taxation of Nigeria)",
  "IBAKM (Institute of Business Analytics and Knowledge Management)",
  "Other Global Professional Bodies",
];

const TABS: Tab[] = [
  { id: "mission", label: "Mission" },
  { id: "vision", label: "Vision" },
  { id: "objectives", label: "Core Objectives" },
  { id: "certifications", label: "Certifications" },
];

/* -------------------------------------------------------------------------- */
/*  Animated counter                                                          */
/* -------------------------------------------------------------------------- */

const AnimatedCounter = memo(function AnimatedCounter({
  end,
  suffix = "",
}: {
  end: number;
  suffix?: string;
}) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (hasAnimated) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setHasAnimated(true);

        const duration = 1800;
        const steps = 48;
        const increment = end / steps;
        const stepDuration = duration / steps;

        let current = 0;
        const timer = setInterval(() => {
          current += increment;
          if (current >= end) {
            setCount(end);
            clearInterval(timer);
          } else {
            setCount(Math.floor(current));
          }
        }, stepDuration);

        return () => clearInterval(timer);
      },
      { threshold: 0.4 },
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, hasAnimated]);

  return (
    <p
      ref={ref}
      className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums lg:text-4xl"
    >
      {count.toLocaleString()}
      {suffix}
    </p>
  );
});

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function AboutPage() {
  const [activeTab, setActiveTab] = useState("mission");

  return (
    <div className="min-h-dvh">
      {/* ── HERO ───────────────────────────────────────────────────────── */}
      <section data-surface="ink" className="relative overflow-hidden section-y">
        <div className="hero-aurora" aria-hidden />
        <div className="hero-grid" aria-hidden />

        <div className="page-container relative">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="max-w-xl">
              <p className="pf-eyebrow">
                <i>01</i> About Pathfinder
              </p>

              <h1 className="mt-5 font-display text-display text-foreground">
                Bridging theory with{" "}
                <span className="text-[var(--brand-amber)]">
                  applied excellence
                </span>
              </h1>

              <p className="mt-6 text-[length:var(--text-body,1.125rem)] leading-relaxed text-muted-foreground">
                We are a premier educational institution dedicated to bridging
                the gap between academic theory and practical application in
                accounting, business, technology, and management. Through our
                dual service model, we equip individuals and organizations with
                the skills needed to excel in today’s professional landscape.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/courses" className="pf-cta">
                  Explore courses
                  <ArrowRight className="size-4 pf-arrow" />
                </Link>
                <Link
                  href="/contact"
                  className=" pf-cta-secondary"
                >
                  Contact us
                </Link>
              </div>
            </div>

            {/* Visual panel */}
            <div className="relative hidden lg:block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-card">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,color-mix(in_oklch,var(--brand-500)_35%,transparent),transparent_55%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,color-mix(in_oklch,var(--brand-amber)_14%,transparent),transparent_50%)]" />

                <div className="absolute inset-6 flex flex-col justify-end">
                  <div className="hero-glass flex items-center gap-4 rounded-xl p-4">
                    <div className="flex size-12 items-center justify-center rounded-xl bg-[color-mix(in_oklch,var(--brand-amber)_20%,transparent)] text-[var(--brand-amber)]">
                      <Award className="size-6" />
                    </div>
                    <div>
                      <p className="font-display text-2xl font-bold text-white tabular-nums">
                        98%
                      </p>
                      <p className="text-sm text-white/65">
                        Student satisfaction
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ──────────────────────────────────────────────────────── */}
      <section data-surface="paper" data-sheet className="section-y">
        <div className="page-container">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {STATS.map((stat) => {
              const numericEnd = parseInt(stat.value, 10);
              return (
                <div
                  key={stat.label}
                  className="pf-card group text-center transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="pf-tile mx-auto mb-4 transition-transform duration-300 group-hover:scale-110">
                    <stat.icon className="size-5" />
                  </div>
                  <AnimatedCounter
                    end={numericEnd}
                    suffix={stat.suffix}
                  />
                  <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── GUIDING PRINCIPLES ─────────────────────────────────────────── */}
      <section data-surface="wash" className="section-y">
        <div className="page-container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="pf-eyebrow justify-center">
              <i>02</i> Principles
            </p>
            <h2 className="mt-3 font-display text-headline text-foreground">
              Our guiding principles
            </h2>
            <p className="mt-3 text-muted-foreground">
              The foundation upon which we build educational excellence and
              professional success.
            </p>
          </div>

          {/* Tabs */}
          <div className="mt-10 flex justify-center overflow-x-auto pb-1">
            <div
              role="tablist"
              aria-label="Guiding principles"
              className="inline-flex rounded-xl border border-border bg-card p-1 shadow-sm"
            >
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-all duration-300",
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab panels */}
          <div className="mt-12 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
            {/* Decorative panel */}
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-card lg:aspect-auto lg:h-[480px]">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklch,var(--brand-500)_22%,transparent),transparent_60%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,color-mix(in_oklch,var(--brand-amber)_12%,transparent),transparent_55%)]" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Featured
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-foreground">
                  {activeTab === "mission"
                    ? "Practical excellence"
                    : activeTab === "vision"
                      ? "Global leadership"
                      : activeTab === "objectives"
                        ? "Strategic goals"
                        : "Professional recognition"}
                </p>
              </div>
            </div>

            {/* Content */}
            <div>
              {activeTab === "mission" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="pf-tile">
                      <Target className="size-5" />
                    </div>
                    <h3 className="font-display text-title text-foreground">
                      Our mission
                    </h3>
                  </div>
                  <p className="text-[15px] leading-relaxed text-muted-foreground">
                    To equip individuals and organizations with practical,
                    globally relevant accounting, business, technology, and
                    management skills through premium education, hands-on
                    training, and innovation-driven faculty engagement.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 pt-2">
                    {[
                      "Practical skill development",
                      "Global curriculum standards",
                      "Industry-aligned training",
                      "Innovative delivery methods",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2.5">
                        <CheckCircle2 className="size-4 shrink-0 text-primary" />
                        <span className="text-sm font-medium text-foreground">
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "vision" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="pf-tile">
                      <Globe className="size-5" />
                    </div>
                    <h3 className="font-display text-title text-foreground">
                      Our vision
                    </h3>
                  </div>
                  <p className="text-[15px] leading-relaxed text-muted-foreground">
                    To become the world’s foremost applied accounting and
                    management institution, recognized globally for producing
                    elite professionals who drive economic transformation and
                    ethical enterprise.
                  </p>
                </div>
              )}

              {activeTab === "objectives" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="pf-tile">
                      <TargetIcon className="size-5" />
                    </div>
                    <h3 className="font-display text-title text-foreground">
                      Core objectives
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {CORE_OBJECTIVES.map((obj, idx) => (
                      <div
                        key={idx}
                        className="flex gap-4 rounded-xl border border-border bg-card p-4"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold tabular-nums text-foreground">
                          {idx + 1}
                        </span>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {obj}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "certifications" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="pf-tile">
                      <Award className="size-5" />
                    </div>
                    <h3 className="font-display text-title text-foreground">
                      Global certifications
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {PROFESSIONAL_CERTIFICATIONS.map((cert) => (
                      <div
                        key={cert}
                        className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand-300"
                      >
                        <div className="pf-tile size-10">
                          <BookMarked className="size-4" />
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          {cert}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── CORE VALUES ────────────────────────────────────────────────── */}
      <section data-surface="paper" className="section-y">
        <div className="page-container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="pf-eyebrow justify-center">
              <i>03</i> Values
            </p>
            <h2 className="mt-3 font-display text-headline text-foreground">
              Our core values
            </h2>
            <p className="mt-3 text-muted-foreground">
              The principles that define our educational philosophy and
              institutional culture.
            </p>
          </div>

          {/* Asymmetric: 3 + 2 on large screens */}
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {CORE_VALUES.map((value, i) => (
              <div
                key={value.title}
                className={cn(
                  "pf-card group transition-transform duration-300 hover:-translate-y-1",
                  i < 3 ? "lg:col-span-2" : "lg:col-span-3",
                )}
              >
                <div className="pf-tile mb-5 transition-transform duration-300 group-hover:scale-110">
                  <value.icon className="size-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── UNIQUE STRENGTHS ───────────────────────────────────────────── */}
      <section data-surface="wash" className="section-y">
        <div className="page-container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="pf-eyebrow justify-center">
              <i>04</i> Strengths
            </p>
            <h2 className="mt-3 font-display text-headline text-foreground">
              Our unique strengths
            </h2>
            <p className="mt-3 text-muted-foreground">
              What sets Pathfinder apart in professional accounting education.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {UNIQUE_STRENGTHS.map((strength) => (
              <div
                key={strength.title}
                className="pf-card group relative transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="pf-tile mb-5 transition-colors group-hover:bg-[color-mix(in_oklch,var(--brand-500)_14%,transparent)]">
                  <strength.icon className="size-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  {strength.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {strength.description}
                </p>
                <ChevronRight className="absolute bottom-6 right-6 size-4 text-primary opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}