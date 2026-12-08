// src/components/marketing/home/PartnersSection.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Award,
  Building2,
  Handshake,
  ArrowUpRight,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Spotlight } from "@/components/ui/spotlight";
import { cn } from "@/lib/utils";

type Partner = {
  id: number;
  name: string;
  description: string;
  logo: string;
  website: string;
};

type Benefit = { icon: LucideIcon; title: string; description: string };

const PARTNERS: readonly Partner[] = [
  {
    id: 1,
    name: "PCOMA",
    description: "Leading provider of professional accounting education",
    logo: "/partners/pathfinder.png",
    website: "https://pathfindercollege.com",
  },
  {
    id: 2,
    name: "WIEMO",
    description: "Nigeria’s premier accounting and finance network",
    logo: "/partners/wiemo.png",
    website: "https://wiemo.com.ng",
  },
];

const BENEFITS: readonly Benefit[] = [
  {
    icon: Award,
    title: "Industry recognition",
    description:
      "Programs aligned with professional bodies and regulatory expectations.",
  },
  {
    icon: Building2,
    title: "Institutional reach",
    description:
      "Partnerships that open doors to firms, campuses, and training centres.",
  },
  {
    icon: Handshake,
    title: "Career pathways",
    description:
      "Access to internships, placement support, and professional networks.",
  },
];

function FeaturedPartner({ partner }: { partner: Partner }) {
  return (
    <div className="group relative h-full">
      <Spotlight />
      <a
        href={partner.website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit ${partner.name} (opens in a new tab)`}
        className={cn(
          "flex h-full flex-col justify-between gap-10 rounded-2xl p-6 sm:p-8",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        <div className="flex items-center justify-between">
          <p className="pf-eyebrow">
            <i>●</i> Official partner
          </p>
          <span className="grid size-9 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:border-[color-mix(in_oklch,var(--brand-amber)_40%,transparent)] group-hover:text-[var(--brand-amber)]">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </div>

        <div
          className="partner-plate relative grid place-items-center overflow-hidden rounded-xl"
          style={{ height: "clamp(9rem, 18vw, 13rem)" }}
        >
          <div className="relative h-3/5 w-3/5">
            <Image
              src={partner.logo}
              alt={`${partner.name} logo`}
              fill
              sizes="(max-width: 768px) 60vw, 28rem"
              className="object-contain transition-transform duration-500 ease-out group-hover:scale-105"
              priority
            />
          </div>
          <span aria-hidden className="partner-sheen" />
        </div>

        <div>
          <h3 className="font-display text-[clamp(1.6rem,3.4vw,2.5rem)] font-bold tracking-tight text-foreground">
            {partner.name}
          </h3>
          <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
            {partner.description}
          </p>
        </div>
      </a>
    </div>
  );
}

function CompactPartner({ partner }: { partner: Partner }) {
  return (
    <div className="group relative h-full">
      <Spotlight />
      <a
        href={partner.website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit ${partner.name} (opens in a new tab)`}
        className={cn(
          "flex h-full flex-col gap-6 rounded-2xl p-5",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        <div className="partner-plate relative h-24 overflow-hidden rounded-xl">
          <Image
            src={partner.logo}
            alt={`${partner.name} logo`}
            fill
            sizes="240px"
            className="object-contain p-4"
          />
        </div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
              {partner.name}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {partner.description}
            </p>
          </div>
          <ArrowUpRight
            className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--brand-amber)]"
            aria-hidden
          />
        </div>
      </a>
    </div>
  );
}

function OpenSlot() {
  return (
    <div className="partner-slot group relative h-full rounded-2xl">
      <svg
        aria-hidden
        className="partner-dash absolute inset-0 h-full w-full overflow-visible"
      >
        <rect
          x="1"
          y="1"
          width="calc(100% - 2px)"
          height="calc(100% - 2px)"
          rx="16"
          ry="16"
        />
      </svg>

      <div className="relative flex h-full flex-col justify-between gap-10 p-[clamp(1.25rem,2.4vw,2rem)]">
        <div className="flex items-center justify-between">
          <p className="pf-eyebrow">
            <i>●</i> Open slot
          </p>
          <span className="grid size-9 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-transform duration-500 ease-[var(--ease-spring)] group-hover:rotate-90 group-hover:border-[color-mix(in_oklch,var(--brand-amber)_40%,transparent)] group-hover:text-[var(--brand-amber)]">
            <Plus className="size-4" aria-hidden />
          </span>
        </div>

        <div>
          <h3 className="font-display text-[clamp(1.4rem,2.8vw,2.1rem)] font-bold tracking-tight text-foreground">
            Your institution{" "}
            <span className="text-[var(--brand-amber)]">could be here.</span>
          </h3>
          <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">
            We’re open to institutional, corporate and academic collaborations
            that improve outcomes for accounting students.
          </p>
          <Link href="/partnership" className="pf-cta mt-6">
            Become a partner
            <ArrowUpRight className="size-4 pf-arrow" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PartnersSection() {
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

  const [featured, ...others] = PARTNERS;

  return (
    <section
      id="partners"
      aria-labelledby="partners-heading"
      data-surface="paper"
      className="pf-root relative isolate overflow-hidden section-y"
    >
      <div className="page-container">
        <header className="mb-[clamp(2.5rem,6vw,4.5rem)] grid items-end gap-[clamp(1.25rem,3vw,2.5rem)] @3xl:grid-cols-12">
          <div className="@3xl:col-span-7">
            <motion.p {...reveal(0)} className="pf-eyebrow mb-5">
              <i>●</i> Partnerships
            </motion.p>
            <motion.h2
              {...reveal(0.06)}
              id="partners-heading"
              className="font-display text-headline font-bold tracking-tight text-foreground"
            >
              Built with institutions that{" "}
              <span className="text-muted-foreground">take accounting</span>{" "}
              <span className="text-brand-amber">seriously.</span>
            </motion.h2>
          </div>
          <motion.p
            {...reveal(0.12)}
            className="max-w-md text-[1.02rem] leading-relaxed text-muted-foreground @3xl:col-span-5 @3xl:justify-self-end"
          >
            We collaborate with education providers and professional networks to
            keep our programs practical, recognised, and connected to real
            career pathways.
          </motion.p>
        </header>

        <ul
          aria-label="Partner organisations"
          className="grid grid-cols-1 gap-[clamp(0.75rem,1.5vw,1.25rem)] @4xl:grid-cols-12"
        >
          {featured && (
            <motion.li {...reveal(0.05)} className="list-none @4xl:col-span-7">
              <FeaturedPartner partner={featured} />
            </motion.li>
          )}
          <motion.li {...reveal(0.12)} className="list-none @4xl:col-span-5">
            <OpenSlot />
          </motion.li>
          {others.map((p, i) => (
            <motion.li
              key={p.id}
              {...reveal(0.05 * (i + 1))}
              className="list-none @4xl:col-span-4"
            >
              <CompactPartner partner={p} />
            </motion.li>
          ))}
        </ul>

        <div
          className="mt-[clamp(3rem,7vw,6rem)] border-t border-border pt-10"
          aria-hidden
        />

        <ul
          className="grid @3xl:grid-cols-3"
          aria-label="Partnership benefits"
        >
          {BENEFITS.map((b, i) => {
            const Icon = b.icon;
            return (
              <motion.li
                key={b.title}
                {...reveal(i * 0.08)}
                className={cn(
                  "group list-none py-8 @3xl:px-7 @3xl:py-10",
                  i > 0 && "@3xl:border-l @3xl:border-border",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-[clamp(2.4rem,4.6vw,3.75rem)] font-bold leading-none tracking-tight text-foreground tabular-nums opacity-90">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Icon
                    className="size-5 text-brand-amber transition-transform duration-300 ease-(--ease-spring) group-hover:-rotate-12 group-hover:scale-125"
                    aria-hidden
                  />
                </div>
                <h3 className="font-display mt-6 text-lg font-bold tracking-tight text-foreground">
                  {b.title}
                </h3>
                <p className="mt-2 max-w-xs text-[0.95rem] leading-relaxed text-muted-foreground">
                  {b.description}
                </p>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}