"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  Award,
  BookImage,
  Briefcase,
  Check,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  Laptop,
  MonitorPlay,
  TrendingUp,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Section } from "@/components/ui cpoy 1/section";
import { Spotlight } from "@/components/ui cpoy 1/spotlight";
import { cn } from "@/lib/utils";

const SpotlightWithChildren = Spotlight as unknown as ComponentType<{
  as?: string;
  className?: string;
  children?: ReactNode;
}>;

/* -------------------------------------------------------------------------- */
/*  Content                                                                   */
/* -------------------------------------------------------------------------- */
type Metric = { to: number; suffix?: string } | { text: string };

type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
  image: string;
  metric: Metric;
  metricLabel: string;
  span: string; // static class strings so Tailwind can see them
  ratio: string;
};

const ASSET = "https://accountantss-pathfinder.vercel.app/assets";

const FEATURES: Feature[] = [
  {
    title: "Expert-Led Training",
    description:
      "Learn from certified accountants and industry professionals with years of real-world experience in accounting, taxation, and financial management.",
    icon: BookImage,
    image: `${ASSET}/F-CTlMFJZc.webp`,
    metric: { to: 20, suffix: "+" },
    metricLabel: "Expert instructors",
    span: "@4xl:col-span-7",
    ratio: "16 / 9",
  },
  {
    title: "Proven Success Rate",
    description:
      "Join thousands of graduates with a 98% pass rate and employment success across leading firms in Nigeria and beyond.",
    icon: TrendingUp,
    image: `${ASSET}/diploma-Bx0v4kKR.webp`,
    metric: { to: 98, suffix: "%" },
    metricLabel: "Pass rate",
    span: "@4xl:col-span-5",
    ratio: "4 / 3",
  },
  {
    title: "Modern Learning Tools",
    description:
      "HD video lectures, interactive quizzes, downloadable resources and a learning platform designed around how you actually study.",
    icon: Laptop,
    image: `${ASSET}/tool2-Dkjm-o88.webp`,
    metric: { text: "24/7" },
    metricLabel: "Access",
    span: "@4xl:col-span-5",
    ratio: "4 / 3",
  },
  {
    title: "Career Placement",
    description:
      "Direct placement opportunities through our corporate network, including Big Four firms and leading Nigerian companies.",
    icon: Briefcase,
    image: `${ASSET}/job-C5HDZGxd.webp`,
    metric: { to: 500, suffix: "+" },
    metricLabel: "Placements",
    span: "@4xl:col-span-7",
    ratio: "16 / 9",
  },
  {
    title: "Flexible Scheduling",
    description:
      "Choose online, physical, or hybrid. Study at your own pace with lifetime access to course materials.",
    icon: Clock,
    image: `${ASSET}/upscalemedia-transformed-BuZfPZV9.jpeg`,
    metric: { to: 3 },
    metricLabel: "Ways to learn",
    span: "@4xl:col-span-7",
    ratio: "16 / 9",
  },
  {
    title: "Personalized Support",
    description:
      "One-on-one mentorship, career counselling and dedicated support from enrolment to job placement.",
    icon: HeartHandshake,
    image: `${ASSET}/one%20on%20one%202-ksSVd6uh.webp`,
    metric: { text: "1-on-1" },
    metricLabel: "Mentorship",
    span: "@4xl:col-span-5",
    ratio: "4 / 3",
  },
];

const JOURNEY: { title: string; text: string; icon: LucideIcon }[] = [
  { title: "Enrol", text: "Pick your qualification and start in minutes.", icon: UserPlus },
  { title: "Learn", text: "Live classes or HD lectures, online or in person.", icon: MonitorPlay },
  { title: "Practise", text: "Quizzes, resources and mentor feedback.", icon: ClipboardCheck },
  { title: "Qualify", text: "Sit your exams with confidence.", icon: Award },
  { title: "Get placed", text: "Introductions through our corporate network.", icon: Briefcase },
];

const BENEFITS = [
  "Industry-recognised certifications",
  "Lifetime course access",
  "Money-back guarantee",
  "Job placement assistance",
];

const STATS: { metric: { to: number; suffix?: string }; label: string }[] = [
  { metric: { to: 500, suffix: "+" }, label: "Students trained" },
  { metric: { to: 98, suffix: "%" }, label: "Success rate" },
  { metric: { to: 20, suffix: "+" }, label: "Expert instructors" },
  { metric: { to: 20, suffix: "+" }, label: "Partner companies" },
];

/* -------------------------------------------------------------------------- */
/*  Count-up (writes to the DOM directly: no re-render per frame)             */
/* -------------------------------------------------------------------------- */
function CountUp({
  to,
  suffix = "",
  className,
}: {
  to: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: "-40px" });

  useEffect(() => {
    const el = ref.current;
    if (!inView || reduce || !el) return;
    const controls = animate(0, to, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = `${Math.round(v)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, reduce, to, suffix]);

  return (
    <>
      <span className="sr-only">{`${to}${suffix}`}</span>
      <span ref={ref} aria-hidden="true" className={className}>
        {`${to}${suffix}`}
      </span>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Feature card                                                              */
/* -------------------------------------------------------------------------- */
function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const reduce = useReducedMotion();
  const { icon: Icon, metric } = feature;

  return (
    <motion.li
      className={`list-none ${feature.span}`}
      {...(reduce
        ? {}
        : {
            initial: { opacity: 0, y: 28 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-60px" },
            transition: {
              type: "spring" as const,
              stiffness: 120,
              damping: 20,
              delay: (index % 2) * 0.08,
            },
          })}
    >
      <SpotlightWithChildren
        as="article"
        className="group h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1"
      >
        <div className="flex h-full flex-col gap-6">
          {/* Image: full colour, navy scrim, white count-up numeral */}
          <div
            className="relative w-full overflow-hidden rounded-2xl bg-secondary"
            style={{ aspectRatio: feature.ratio }}
          >
            <Image
              src={feature.image}
              alt={`${feature.title} illustration`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 58vw, 48rem"
              className="object-cover saturate-[0.85] transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.06] group-hover:saturate-[1.1]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in oklch, var(--brand-navy) 14%, transparent) 0%, transparent 38%, color-mix(in oklch, var(--brand-navy) 80%, transparent) 100%)",
              }}
            />
            <span
              aria-hidden="true"
              className="absolute top-4 left-4 rounded-full bg-white/85 px-3 py-1 font-mono text-[11px] font-bold text-brand-900 tabular-nums backdrop-blur"
            >
              {String(index + 1).padStart(2, "0")}
            </span>

            <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-4 text-white">
              <p
                className="pf-display leading-none font-extrabold drop-shadow-sm"
                style={{ fontSize: "clamp(2.2rem, 5vw, 3.75rem)", letterSpacing: "-0.03em" }}
              >
                {"to" in metric ? (
                  <CountUp to={metric.to} suffix={metric.suffix} />
                ) : (
                  metric.text
                )}
              </p>
              <p className="pb-1 text-right text-[11px] font-bold tracking-[0.16em] text-white/85 uppercase">
                {feature.metricLabel}
              </p>
            </div>
          </div>

          {/* Copy */}
          <div className="flex items-start gap-4">
            <span className="pf-tile transition-transform duration-300 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] group-hover:-rotate-6 group-hover:scale-110">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="pf-display text-xl leading-snug font-bold" style={{ color: "var(--pf-ink)" }}>
                {feature.title}
              </h3>
              <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed">{feature.description}</p>
              <span
                aria-hidden="true"
                className="mt-4 block h-0.5 w-10 rounded-full bg-linear-to-r from-primary to-brand-amber transition-all duration-500 group-hover:w-24"
              />
            </div>
          </div>
        </div>
      </SpotlightWithChildren>
    </motion.li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Journey: the line draws as you scroll                                     */
/* -------------------------------------------------------------------------- */
function Journey() {
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const n = JOURNEY.length;
  const [reached, setReached] = useState(reduce ? n : 1);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 60%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 110, damping: 26, restDelta: 0.001 });

  useMotionValueEvent(fill, "change", (v) => {
    if (!reduce) setReached(Math.min(n, Math.floor(v * (n - 1) + 0.001) + 1));
  });
  return (
    <ol ref={ref} className="relative mt-10 grid gap-8 p-0 @3xl:grid-cols-5 @3xl:gap-4">
      {/* Wide: horizontal rail */}
      <span
        aria-hidden="true"
        className="absolute hidden h-px bg-border @3xl:block"
        style={{ left: "10%", right: "10%", top: "1.25rem" }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute hidden h-px origin-left bg-linear-to-r from-primary to-brand-amber @3xl:block"
        style={{ left: "10%", right: "10%", top: "1.25rem", scaleX: reduce ? 1 : fill }}
      />
      {/* Narrow: vertical rail */}
      <span aria-hidden="true" className="absolute top-5 bottom-5 left-5 w-px bg-border @3xl:hidden" />
      <motion.span
        aria-hidden="true"
        className="absolute top-5 bottom-5 left-5 w-px origin-top bg-linear-to-b from-primary to-brand-amber @3xl:hidden"
        style={{ scaleY: reduce ? 1 : fill }}
      />

      {JOURNEY.map((s, i) => {
        const on = i < (reduce ? n : reached);
        const Icon = s.icon;
        return (
          <li
            key={s.title}
            className="relative flex list-none gap-4 @3xl:flex-col @3xl:items-center @3xl:gap-5 @3xl:text-center"
          >
            <span
              className={cn(
                "relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-all duration-500",
                on
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_6px_color-mix(in_oklch,var(--brand-500)_16%,transparent)]"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="block">
              <span className="pf-eyebrow @3xl:justify-center">
                <i>{String(i + 1).padStart(2, "0")}</i>
              </span>
              <span className="font-display mt-1 block text-base font-bold text-foreground">{s.title}</span>
              <span className="mt-1 block max-w-[16rem] text-sm leading-relaxed">{s.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */
export default function Features() {
  const reduce = useReducedMotion();
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-60px" },
          transition: { type: "spring" as const, stiffness: 120, damping: 20, delay },
        };

  return (
    <Section surface="wash" id="features" labelledBy="features-heading">
      <div
        className="@container mx-auto w-full"
        style={{
          maxWidth: "88rem",
          paddingInline: "clamp(1rem, 4vw, 3rem)",
          paddingBlock: "clamp(4rem, 9vw, 8rem)",
        }}
      >
        {/* Header: asymmetric, left-aligned */}
        <header
          className="grid items-end @3xl:grid-cols-12"
          style={{ gap: "clamp(1.25rem, 3vw, 2.5rem)", marginBottom: "clamp(2.5rem, 6vw, 5rem)" }}
        >
          <div className="@3xl:col-span-7">
            <motion.p {...reveal(0)} className="pf-eyebrow mb-5">
              <Award className="h-3.5 w-3.5" aria-hidden="true" /> Our competitive advantage
            </motion.p>
            <motion.h2
              {...reveal(0.06)}
              id="features-heading"
              className="pf-display font-bold"
              style={{
                color: "var(--pf-ink)",
                fontSize: "clamp(2.1rem, 5.6vw, 4.5rem)",
                lineHeight: 1,
                letterSpacing: "-0.035em",
              }}
            >
              Everything you need
              <br />
              <span style={{ color: "var(--pf-accent)" }}>to qualify.</span>
            </motion.h2>
          </div>
          <motion.p
            {...reveal(0.12)}
            className="max-w-md text-[1.02rem] leading-relaxed @3xl:col-span-5 @3xl:justify-self-end"
          >
            Comprehensive training, career support and industry connections, built to move your
            accounting career from enrolment to offer letter.
          </motion.p>
        </header>

        {/* Bento */}
        <ul
          aria-label="Platform features"
          className="grid grid-cols-1 p-0 @4xl:grid-cols-12"
          style={{ gap: "clamp(0.75rem, 1.5vw, 1.25rem)" }}
        >
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} feature={f} index={i} />
          ))}
        </ul>

        {/* Journey + benefits */}
        <motion.div {...reveal()} style={{ marginTop: "clamp(0.75rem, 1.5vw, 1.25rem)" }}>
          <SpotlightWithChildren>
            <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
              <div>
                <p className="pf-eyebrow mb-4">
                  <i>●</i> From enrolment to job offer
                </p>
                <h3
                  className="pf-display font-extrabold"
                  style={{
                    color: "var(--pf-ink)",
                    fontSize: "clamp(1.6rem, 3.6vw, 2.75rem)",
                    lineHeight: 1.05,
                    letterSpacing: "-0.03em",
                  }}
                >
                  We&rsquo;ve got you <span style={{ color: "var(--pf-accent)" }}>covered.</span>
                </h3>
              </div>
              <Link href="/courses" className="pf-cta self-start @3xl:self-auto">
                Start learning
                <ArrowRight className="pf-arrow h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <Journey />

            <ul aria-label="Key benefits" className="mt-10 flex flex-wrap gap-2.5 border-t border-border p-0 pt-6">
              {BENEFITS.map((b) => (
                <li
                  key={b}
                  className="inline-flex list-none items-center gap-2 rounded-full border border-border bg-secondary px-3.5 py-2 text-[13px] font-semibold text-foreground"
                >
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                  {b}
                </li>
              ))}
            </ul>
          </SpotlightWithChildren>
        </motion.div>

        {/* Ledger stats: no boxes, hairline dividers */}
        <div className="pf-ledger" style={{ marginTop: "clamp(2.5rem, 6vw, 5rem)" }} aria-hidden="true" />
        <dl aria-label="Platform statistics" className="grid grid-cols-2 @3xl:grid-cols-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              {...reveal(i * 0.07)}
              className="flex flex-col-reverse gap-3 py-8 pl-5 @3xl:py-10"
              style={{ borderLeft: "1px solid color-mix(in oklch, var(--pf-ink) 12%, transparent)" }}
            >
              <dd
                className="pf-display m-0 leading-none font-extrabold"
                style={{
                  color: "var(--pf-ink)",
                  fontSize: "clamp(2.4rem, 5.4vw, 4.5rem)",
                  letterSpacing: "-0.04em",
                }}
              >
                <CountUp to={s.metric.to} suffix={s.metric.suffix} />
              </dd>
              <dt className="pf-eyebrow">{s.label}</dt>
            </motion.div>
          ))}
        </dl>
      </div>
    </Section>
  );
}