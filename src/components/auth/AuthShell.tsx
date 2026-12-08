// src/components/auth/AuthShell.tsx
// Server component. Lives in app/(auth)/layout.tsx, so it PERSISTS between
// /login, /register and /forgot-password: only the form side re-animates
// (via app/(auth)/template.tsx), the image never remounts.
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cacheLife } from "next/cache";
import { AppearanceMenu } from "@/components/theme/AppearanceMenu";

// next.config → images.remotePatterns must allow this host,
// or copy the file into /public and use a local path.
async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

const AUTH_IMAGE =
  "https://accountantss-pathfinder.vercel.app/assets/diploma-Bx0v4kKR.webp";

// Product capabilities are more useful here than unsupported performance claims.
const PROOF = [
  { value: "Courses", label: "Self-paced learning" },
  { value: "Programmes", label: "Structured pathways" },
  { value: "Cohorts", label: "Student community" },
];

function Brand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Accountant Pathfinder, home"
      className={`flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${className ?? ""}`}
    >
      <Image src="/AP-Logo-5-1.svg" alt="" width={32} height={32} className="size-8" priority />
      <span className="font-display text-lg font-semibold tracking-tight">Pathfinder</span>
    </Link>
  );
}

export async function AuthShell({ children }: { children: ReactNode }) {
  const currentYear = await getCurrentYear();
  return (
    <div className="auth-shell relative min-h-dvh bg-background">
      {/* ───────── Desktop media panel (diagonal right edge) ───────── */}
      <div className="auth-media absolute inset-y-0 left-0 hidden lg:block">
        <div data-surface="ink" className="pf-root dark relative size-full overflow-hidden">
          <Image
            src={AUTH_IMAGE}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 58vw, 0px"
            className="auth-kenburns object-cover"
          />
          {/* Navy scrim keeps text AA-legible over any photo */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklch, var(--brand-navy) 55%, transparent) 0%, color-mix(in oklch, var(--brand-navy) 25%, transparent) 40%, color-mix(in oklch, var(--brand-navy) 92%, transparent) 100%)",
            }}
          />
          <div aria-hidden className="hero-grain" />

          <div className="relative z-10 flex h-full flex-col justify-between p-[clamp(1.75rem,3.5vw,3.5rem)] pr-[calc(var(--auth-slant)+clamp(1.75rem,3.5vw,3.5rem))]">
            <Brand className="text-white" />

            <div>
              <p className="pf-eyebrow mb-4 text-white/80">
                <i>●</i> Accountant Pathfinder
              </p>
              <p className="pf-display max-w-md text-[clamp(1.9rem,3.2vw,3rem)] leading-[1.08] font-bold tracking-[-0.03em] text-white">
                Your path from enrolment to{" "}
                <span style={{ color: "var(--brand-amber)" }}>offer letter.</span>
              </p>

              <dl className="mt-8 flex gap-3">
                {PROOF.map((p) => (
                  <div
                    key={p.label}
                    className="hero-glass rounded-2xl px-4 py-3 text-white"
                  >
                    <dd className="font-display text-xl leading-none font-semibold tabular-nums">
                      {p.value}
                    </dd>
                    <dt className="mt-1 text-[11px] font-semibold tracking-[0.14em] text-white/75 uppercase">
                      {p.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Amber hairline that draws itself along the diagonal (outside the clip) */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-y-0 hidden h-full lg:block"
        style={{ left: "var(--auth-split)", width: "var(--auth-slant)" }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line
          className="auth-line"
          x1="100"
          y1="0"
          x2="0"
          y2="100"
          pathLength={1}
          stroke="var(--brand-amber)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* ───────── Mobile banner (slanted bottom) ───────── */}
      <div
        data-surface="ink"
        className="auth-banner pf-root dark relative h-44 overflow-hidden lg:hidden"
      >
        <Image
          src={AUTH_IMAGE}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklch, var(--brand-navy) 60%, transparent), color-mix(in oklch, var(--brand-navy) 88%, transparent))",
          }}
        />
        <div className="relative z-10 flex h-full items-start p-5">
          <Brand className="text-white" />
        </div>
      </div>

      {/* Theme switch floats above both layouts */}
      <div className="absolute top-4 right-4 z-30 rounded-xl bg-background/70 backdrop-blur">
        <AppearanceMenu />
      </div>

      {/* ───────── Form column ───────── */}
      <main className="relative z-10 flex min-h-[calc(100dvh-11rem)] flex-col lg:ml-[var(--auth-split)] lg:min-h-dvh lg:pl-[calc(var(--auth-slant)*0.9)]">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-[clamp(1.25rem,4vw,2rem)] py-10">
          {children}
        </div>

        <footer className="px-6 pb-6 text-center text-xs text-muted-foreground">
          <span>© {currentYear} Accountant Pathfinder</span>
          <span aria-hidden> · </span>
          <Link href="/legal/privacy" className="underline-offset-2 hover:text-foreground hover:underline">
            Privacy
          </Link>
          <span aria-hidden> · </span>
          <Link href="/legal/terms" className="underline-offset-2 hover:text-foreground hover:underline">
            Terms
          </Link>
        </footer>
      </main>
    </div>
  );
}