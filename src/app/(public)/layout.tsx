// src/app/(public)/layout.tsx
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { cacheLife } from "next/cache";
import PublicNavbar from "@/components/layout/PublicNavbar";

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

function PromoBar() {
  return (
    <div className="relative z-50 bg-[var(--brand-navy)] text-white">
      <div className="page-container flex h-10 items-center justify-center gap-x-3 text-[13px] font-medium tracking-wide">
        <span className="hidden text-white/70 sm:inline">
          Build your next accounting skill
        </span>
        <Link
          href="/programs"
          className="group inline-flex items-center gap-1.5 text-white transition-colors hover:text-[var(--brand-amber)] focus-visible:outline-offset-2"
        >
          Explore programmes
          <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

async function Footer() {
  const currentYear = await getCurrentYear();
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="page-container section-y">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--brand-navy)] text-[13px] font-bold text-white">
                Pf
              </span>
              <span className="font-display text-lg font-semibold tracking-tight">
                Pathfinder
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Structured certification pathways and live cohort learning for
              professionals who refuse to settle for surface-level courses.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Learn
            </h3>
            <ul className="mt-4 space-y-2.5">
              {["Programs", "Courses", "Cohorts", "Certificates"].map((l) => (
                <li key={l}>
                  <Link
                    href={`/${l.toLowerCase()}`}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              {["About", "Contact", "Careers", "FAQ"].map((l) => (
                <li key={l}>
                  <Link
                    href={`/${l.toLowerCase()}`}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Legal
            </h3>
            <ul className="mt-4 space-y-2.5">
              {[
                { label: "Terms", href: "/legal/terms" },
                { label: "Privacy", href: "/legal/privacy" },
                { label: "Refunds", href: "/legal/refunds" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-border pt-8 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            © {currentYear} Accountant Pathfinder. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Built for serious learners in Nigeria & beyond.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PromoBar />
      <Suspense fallback={<div className="h-16" aria-hidden />}><PublicNavbar /></Suspense>
      {/* id="main" is required by the navbar skip link */}
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}