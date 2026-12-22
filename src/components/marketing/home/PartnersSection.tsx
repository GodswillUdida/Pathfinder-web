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
import { Spotlight } from "@/components/ui cpoy 1/spotlight";
import { cn } from "@/lib/utils";
import { ComponentType, ReactNode } from "react";

const SpotlightWithChildren = Spotlight as unknown as ComponentType<{
  as?: string;
  className?: string;
  children?: ReactNode;
}>;

/* -------------------------------------------------------------------------- */
/*  Content                                                                   */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/*  Featured partner                                                          */
/* -------------------------------------------------------------------------- */

function FeaturedPartner({ partner }: { partner: Partner }) {
  return (
    <SpotlightWithChildren className="group h-full">
      <a
        href={partner.website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit ${partner.name} (opens in a new tab)`}
        className={cn(
          "flex h-full flex-col justify-between gap-10 rounded-2xl p-6 sm:p-8",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        <div className="flex items-center justify-between">
          <p className="pf-eyebrow">
            <i>●</i> Official partner
          </p>
          <span className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:border-brand-amber/40 group-hover:text-brand-amber">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div
          className="partner-plate relative grid place-items-center overflow-hidden rounded-xl bg-secondary/40"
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
          <span aria-hidden="true" className="partner-sheen" />
        </div>

        <div>
          <h3
            className="font-display font-extrabold tracking-tight text-brand-navy"
            style={{
              fontSize: "clamp(1.6rem, 3.4vw, 2.5rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
            }}
          >
            {partner.name}
          </h3>
          <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
            {partner.description}
          </p>
        </div>
      </a>
    </SpotlightWithChildren>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compact partner                                                           */
/* -------------------------------------------------------------------------- */

function CompactPartner({ partner }: { partner: Partner }) {
  return (
    <SpotlightWithChildren className="group h-full">
      <a
        href={partner.website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit ${partner.name} (opens in a new tab)`}
        className={cn(
          "flex h-full flex-col gap-6 rounded-2xl p-5",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        <div className="partner-plate relative h-24 overflow-hidden rounded-xl bg-secondary/40">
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
            <h3 className="font-display text-lg font-bold tracking-tight text-brand-navy">
              {partner.name}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {partner.description}
            </p>
          </div>
          <ArrowUpRight
            className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-amber"
            aria-hidden="true"
          />
        </div>
      </a>
    </SpotlightWithChildren>
  );
}

/* -------------------------------------------------------------------------- */
/*  Open slot                                                                 */
/* -------------------------------------------------------------------------- */

function OpenSlot() {
  return (
    <div className="partner-slot group relative h-full rounded-2xl">
      <svg
        aria-hidden="true"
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
          <span className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-90 group-hover:border-brand-amber/40 group-hover:text-brand-amber">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div>
          <h3
            className="font-display font-extrabold tracking-tight text-brand-navy"
            style={{
              fontSize: "clamp(1.4rem, 2.8vw, 2.1rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
            }}
          >
            Your institution{" "}
            <span className="text-brand-amber">could be here.</span>
          </h3>
          <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">
            We’re open to institutional, corporate and academic collaborations
            that improve outcomes for accounting students.
          </p>
          <Link
            href="/partnership"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-navy/90"
          >
            Become a partner
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

export default function PartnersSection() {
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
      className="pf-root relative isolate overflow-hidden"
      style={{ contain: "layout paint style" }}
    >
      {/* Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -z-10 rounded-full blur-3xl"
        style={{
          top: "-6rem",
          right: "-6rem",
          width: "clamp(16rem, 38vw, 32rem)",
          aspectRatio: "1",
          background:
            "color-mix(in oklch, var(--brand-navy) 12%, transparent)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(color-mix(in oklch, var(--foreground) 6%, transparent) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
          maskImage: "linear-gradient(180deg, black, transparent 70%)",
          WebkitMaskImage: "linear-gradient(180deg, black, transparent 70%)",
        }}
      />

      <div
        className="@container mx-auto w-full"
        style={{
          maxWidth: "88rem",
          paddingInline: "clamp(1rem, 4vw, 3rem)",
          paddingBlock: "clamp(4rem, 9vw, 8rem)",
        }}
      >
        {/* Header */}
        <header
          className="grid items-end @3xl:grid-cols-12"
          style={{
            gap: "clamp(1.25rem, 3vw, 2.5rem)",
            marginBottom: "clamp(2.5rem, 6vw, 4.5rem)",
          }}
        >
          <div className="@3xl:col-span-7">
            <motion.p {...reveal(0)} className="pf-eyebrow mb-5">
              <i>●</i> Partnerships
            </motion.p>
            <motion.h2
              {...reveal(0.06)}
              id="partners-heading"
              className="font-display font-extrabold tracking-tight text-brand-navy"
              style={{
                fontSize: "clamp(2.1rem, 5.2vw, 4.25rem)",
                lineHeight: 1,
                letterSpacing: "-0.035em",
              }}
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

        {/* Bento */}
        <ul
          aria-label="Partner organisations"
          className="grid grid-cols-1 @4xl:grid-cols-12"
          style={{ gap: "clamp(0.75rem, 1.5vw, 1.25rem)" }}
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

        {/* Benefits */}
        <div
          className="mt-[clamp(3rem,7vw,6rem)] border-t border-border pt-10"
          aria-hidden="true"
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
                  "group list-none py-8 @3xl:py-10 @3xl:px-7",
                  i > 0 && "@3xl:border-l @3xl:border-border",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-display font-extrabold leading-none tabular-nums text-brand-navy"
                    style={{
                      fontSize: "clamp(2.4rem, 4.6vw, 3.75rem)",
                      letterSpacing: "-0.04em",
                      opacity: 0.9,
                    }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Icon
                    className="h-5 w-5 text-brand-amber transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-12 group-hover:scale-125"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-display mt-6 text-lg font-bold tracking-tight text-brand-navy">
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