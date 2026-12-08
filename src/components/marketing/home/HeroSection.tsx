// src/components/marketing/home/HeroSection.tsx
import Link from "next/link";
import { ArrowRight, Award, Calendar, Play, Users } from "lucide-react";

export function HeroSection() {
  return (
    <section data-surface="ink" className="relative overflow-hidden section-y">
      <div className="hero-aurora" aria-hidden />
      <div className="hero-grid" aria-hidden />
      <div className="hero-grain" aria-hidden />

      <div className="page-container relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          {/* Editorial */}
          <div className="max-w-2xl">
            <div className="hero-pill text-white/80 dark:white">
              <span className="hero-pulse" />
              Accounting education · Online and guided learning
            </div>

            <h1 className="mt-7 font-display text-display text-white/50 ">
              Build your accounting
              <span className="mt-1 block text-brand-amber">
                career with clarity
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-(length:--text-body,1.125rem) leading-relaxed text-muted-foreground">
              Explore accounting programmes and focused online courses, with a clear path from learning the fundamentals to building professional confidence.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link href="/apply" className="pf-cta">
                Explore programmes
                <ArrowRight className="size-4 pf-arrow" />
              </Link>

              <Link href="/programs" className="hero-ghost">
                <span className="hero-play">
                  <Play className="size-3.5 fill-current" />
                </span>
                Browse courses
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Users className="size-4 opacity-70" />
                ICAN · ATS · SAGE
              </span>
              <span className="inline-flex items-center gap-2">
                <Award className="size-4 opacity-70" />
                Online courses and guided cohorts
              </span>
            </div>
          </div>

          {/* Visual panel */}
          <div className="relative hidden lg:block">
            <div className="relative aspect-4/5 overflow-hidden rounded-2xl border border-white/10 bg-card">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,color-mix(in_oklch,var(--brand-500)_40%,transparent),transparent_55%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,color-mix(in_oklch,var(--brand-amber)_18%,transparent),transparent_50%)]" />

              <div className="absolute inset-6 flex flex-col justify-between">
                <div className="hero-glass rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-[color-mix(in_oklch,var(--brand-amber)_20%,transparent)] text-brand-amber">
                      <Calendar className="size-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-white/60">
                        Live session
                      </p>
                      <p className="text-sm font-semibold text-white">
                        Financial Accounting
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="hero-glass rounded-xl p-4">
                    <p className="text-xs font-medium text-white/50">
                      Current module
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      Module 02 · Adjusting entries
                    </p>
                    <div className="hero-track mt-3">
                      <div className="hero-fill w-[68%]" />
                    </div>
                  </div>
                  <div className="hero-glass flex items-center gap-3 rounded-xl px-4 py-3">
                    <div className="flex size-8 items-center justify-center rounded-full bg-white/10">
                      <Play className="size-3.5 text-white" />
                    </div>
                    <span className="text-sm font-medium text-white">
                      Continue learning
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}