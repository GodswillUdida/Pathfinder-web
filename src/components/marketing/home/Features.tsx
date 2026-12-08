// src/components/sections/Features.tsx
"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
  Pause,
  Play,
  TrendingUp,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
// npx shadcn@latest add tabs card badge button separator
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Section } from "@/components/ui/section";
import { Spotlight } from "@/components/ui/spotlight";
import { useAppearance } from "@/hooks/use-appearance";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Content                                                                   */
/* -------------------------------------------------------------------------- */

type Metric = { to: number; suffix?: string } | { text: string };

interface Feature {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  image: string;
  metric: Metric;
  metricLabel: string;
  /** Short proof points, taken from the description copy. */
  tags: string[];
}

// next.config.ts → images.remotePatterns must allow this host,
// or (better) copy these files into /public and use local paths.
const ASSET = "https://accountantss-pathfinder.vercel.app/assets";

const FEATURES: Feature[] = [
  {
    id: "expert",
    title: "Expert-Led Training",
    description:
      "Learn from certified accountants and industry professionals with years of real-world experience in accounting, taxation, and financial management.",
    icon: BookImage,
    image: `${ASSET}/F-CTlMFJZc.webp`,
    metric: { to: 20, suffix: "+" },
    metricLabel: "Expert instructors",
    tags: ["Accounting", "Taxation", "Financial management"],
  },
  {
    id: "results",
    title: "Proven Success Rate",
    description:
      "Join thousands of graduates with a 98% pass rate and employment success across leading firms in Nigeria and beyond.",
    icon: TrendingUp,
    image: `${ASSET}/diploma-Bx0v4kKR.webp`,
    metric: { to: 98, suffix: "%" },
    metricLabel: "Pass rate",
    tags: ["98% pass rate", "Leading firms", "Nigeria & beyond"],
  },
  {
    id: "tools",
    title: "Modern Learning Tools",
    description:
      "HD video lectures, interactive quizzes, downloadable resources and a learning platform designed around how you actually study.",
    icon: Laptop,
    image: `${ASSET}/tool2-Dkjm-o88.webp`,
    metric: { text: "24/7" },
    metricLabel: "Access",
    tags: ["HD video lectures", "Interactive quizzes", "Downloadable resources"],
  },
  {
    id: "careers",
    title: "Career Placement",
    description:
      "Direct placement opportunities through our corporate network, including Big Four firms and leading Nigerian companies.",
    icon: Briefcase,
    image: `${ASSET}/job-C5HDZGxd.webp`,
    metric: { to: 500, suffix: "+" },
    metricLabel: "Placements",
    tags: ["Corporate network", "Big Four firms", "Leading Nigerian companies"],
  },
  {
    id: "flexible",
    title: "Flexible Scheduling",
    description:
      "Choose online, physical, or hybrid. Study at your own pace with lifetime access to course materials.",
    icon: Clock,
    image: `${ASSET}/upscalemedia-transformed-BuZfPZV9.jpeg`,
    metric: { to: 3 },
    metricLabel: "Ways to learn",
    tags: ["Online", "Physical", "Hybrid", "Lifetime access"],
  },
  {
    id: "support",
    title: "Personalized Support",
    description:
      "One-on-one mentorship, career counselling and dedicated support from enrolment to job placement.",
    icon: HeartHandshake,
    image: `${ASSET}/one%20on%20one%202-ksSVd6uh.webp`,
    metric: { text: "1-on-1" },
    metricLabel: "Mentorship",
    tags: ["Mentorship", "Career counselling", "Enrolment to placement"],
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

const AUTOPLAY_MS = 7000;
const pad = (n: number) => String(n).padStart(2, "0");
const metricText = (m: Metric) =>
  "to" in m ? `${m.to}${m.suffix ?? ""}` : m.text;

/* -------------------------------------------------------------------------- */
/*  Hooks                                                                     */
/* -------------------------------------------------------------------------- */

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const subscribeDesktop = (cb: () => void) => {
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** Drives Tabs orientation so arrow-key behaviour matches the visual layout. */
function useIsDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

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
  // const { reduceMotion } = useAppearance();
  const inView = useInView(ref, { once: true, margin: "-40px" });

  // Layout effect: set the start value BEFORE paint (no final→0 flash)
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!inView || reduce || !el) return;
    el.textContent = `0${suffix}`;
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
/*  Stage: the big panel on the right (shadcn Card)                           */
/* -------------------------------------------------------------------------- */

function Stage({
  feature,
  playing,
  onTogglePlay,
  canAutoplay,
}: {
  feature: Feature;
  playing: boolean;
  onTogglePlay: () => void;
  canAutoplay: boolean;
}) {
  const { metric } = feature;

  return (
    <Card className="gap-0 overflow-hidden rounded-3xl border-border bg-card py-0 shadow-(--pf-shadow,none)">
      <div className="relative aspect-16/10 w-full overflow-hidden bg-secondary">
        <Image
          src={feature.image}
          alt="" // decorative: the title and description sit right below
          fill
          sizes="(min-width: 1024px) 52vw, 100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklch, var(--brand-navy) 18%, transparent) 0%, transparent 35%, color-mix(in oklch, var(--brand-navy) 86%, transparent) 100%)",
          }}
        />

        <Badge
          variant="outline"
          className="absolute top-4 left-4 border-white/25 bg-brand-navy/55 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-white uppercase backdrop-blur"
        >
          {feature.metricLabel}
        </Badge>

        {canAutoplay && (
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onTogglePlay}
            aria-label={playing ? "Pause auto-play" : "Resume auto-play"}
            className="absolute top-3.5 right-4 size-8 rounded-full border-white/25 bg-brand-navy/55 text-white backdrop-blur hover:bg-brand-navy/80 hover:text-white"
          >
            {playing ? (
              <Pause className="size-3.5" aria-hidden />
            ) : (
              <Play className="size-3.5" aria-hidden />
            )}
          </Button>
        )}

        <p className="pf-display absolute inset-x-5 bottom-4 text-[clamp(2.4rem,6vw,4.5rem)] leading-none font-bold tracking-[-0.03em] text-white drop-shadow-sm">
          {"to" in metric ? (
            <CountUp to={metric.to} suffix={metric.suffix} />
          ) : (
            metric.text
          )}
        </p>
      </div>

      <CardHeader className="gap-2 px-6 pt-6">
        <CardTitle className="font-display text-2xl leading-snug font-semibold tracking-tight">
          {feature.title}
        </CardTitle>
        <CardDescription className="max-w-prose text-[0.95rem] leading-relaxed">
          {feature.description}
        </CardDescription>
      </CardHeader>

      <CardFooter className="flex-wrap gap-2 px-6 pt-4 pb-6">
        {feature.tags.map((t) => (
          <Badge
            key={t}
            variant="secondary"
            className="rounded-full px-3 py-1 text-xs font-semibold"
          >
            {t}
          </Badge>
        ))}
      </CardFooter>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Showcase: shadcn Tabs as the selector + sticky stage                      */
/* -------------------------------------------------------------------------- */

function Showcase() {
  const osReduce = useReducedMotion();
  const { reduceMotion } = useAppearance();
  // The in-app "Reduce motion" switch collapses animation durations to ~0ms,
  // which would make the timer fire instantly. Treat it as "no autoplay".
  const canAutoplay = !osReduce && !reduceMotion;

  const isDesktop = useIsDesktop();
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { margin: "-20% 0px -20% 0px" });

  const [active, setActive] = useState(FEATURES[0].id);
  const [playing, setPlaying] = useState(true);
  const [hold, setHold] = useState(false); // pointer/focus inside → pause

  const running = canAutoplay && playing && inView && !hold;

  const next = () =>
    setActive((cur) => {
      const i = FEATURES.findIndex((f) => f.id === cur);
      return FEATURES[(i + 1) % FEATURES.length].id;
    });

  return (
    <div
      ref={rootRef}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <Tabs
        value={active}
        // A manual choice means the reader is driving: stop auto-play (WCAG 2.2.2)
        onValueChange={(v) => {
          setActive(String(v));
          setPlaying(false);
        }}
        orientation={isDesktop ? "vertical" : "horizontal"}
        className="grid items-start gap-5 lg:grid-cols-12 lg:gap-8"
      >
        {/* Selector */}
        <TabsList
          aria-label="Platform features"
          className={cn(
            "h-auto w-full flex-row justify-start gap-1.5 overflow-x-auto rounded-none bg-transparent p-0",
            "snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "lg:col-span-5 lg:flex-col lg:overflow-visible",
          )}
        >
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            const isActive = f.id === active;
            return (
              <TabsTrigger
                key={f.id}
                value={f.id}
                className={cn(
                  "group relative h-auto min-w-[16rem] flex-none snap-start justify-start gap-3 overflow-hidden",
                  "rounded-2xl border border-transparent px-3.5 py-3 text-left text-foreground shadow-none",
                  "transition-[background-color,border-color,box-shadow] duration-300",
                  "hover:bg-card/70 lg:w-full lg:min-w-0",
                  // Radix uses data-state="active"; Base UI (shadcn base-nova) uses data-active
                  "data-[state=active]:border-border data-[state=active]:bg-card data-[state=active]:shadow-sm",
                  "data-active:border-border data-active:bg-card data-active:shadow-sm",
                  "focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {pad(i + 1)}
                </span>
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground",
                    "transition-[background-color,color,transform] duration-300 [transition-timing-function:var(--ease-spring)]",
                    "group-data-[state=active]:scale-105 group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground",
                    "group-data-active:scale-105 group-data-active:bg-primary group-data-active:text-primary-foreground",
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[15px] font-semibold tracking-tight">
                    {f.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {f.metricLabel}
                  </span>
                </span>
                <span className="font-display text-sm font-semibold text-muted-foreground tabular-nums transition-colors group-data-[state=active]:text-foreground group-data-active:text-foreground">
                  {metricText(f.metric)}
                </span>

                {/* Auto-play timer: fires next() when it completes */}
                {isActive && canAutoplay && playing && (
                  <span
                    aria-hidden
                    className="absolute inset-x-3.5 bottom-0 h-0.5 rounded-full bg-primary/15"
                  >
                    <span
                      key={active}
                      className="feat-timer block h-full rounded-full bg-primary"
                      style={{
                        animationPlayState: running ? "running" : "paused",
                        ["--feat-ms" as string]: `${AUTOPLAY_MS}ms`,
                      }}
                      onAnimationEnd={next}
                    />
                  </span>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Stage */}
        <div className="lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:col-span-7">
          {FEATURES.map((f) => (
            <TabsContent
              key={f.id}
              value={f.id}
              className={cn(
                "mt-0 outline-none",
                // Only the active panel is mounted, so animate on mount
                "animate-in fade-in-0 slide-in-from-bottom-3 duration-500",
              )}
            >
              <Stage
                feature={f}
                playing={playing}
                canAutoplay={canAutoplay}
                onTogglePlay={() => setPlaying((p) => !p)}
              />
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Journey: the line draws as you scroll                                     */
/* -------------------------------------------------------------------------- */

function Journey() {
  const osReduce = useReducedMotion();
  const { reduceMotion } = useAppearance();
  const reduce = !!osReduce || reduceMotion;

  const ref = useRef<HTMLOListElement>(null);
  const n = JOURNEY.length;
  const [reached, setReached] = useState(1);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "end 60%"],
  });
  const fill = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  useMotionValueEvent(fill, "change", (v) => {
    if (!reduce) setReached(Math.min(n, Math.floor(v * (n - 1) + 0.001) + 1));
  });

  const done = reduce ? n : reached;

  return (
    <ol
      ref={ref}
      className="relative mt-10 grid list-none gap-8 p-0 md:grid-cols-5 md:gap-4"
    >
      {/* Wide: horizontal rail */}
      <span
        aria-hidden="true"
        className="absolute hidden h-px bg-border md:block"
        style={{ left: "10%", right: "10%", top: "1.25rem" }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute hidden h-px origin-left bg-linear-to-r from-primary to-brand-amber md:block"
        style={{ left: "10%", right: "10%", top: "1.25rem", scaleX: reduce ? 1 : fill }}
      />
      {/* Narrow: vertical rail */}
      <span aria-hidden="true" className="absolute top-5 bottom-5 left-5 w-px bg-border md:hidden" />
      <motion.span
        aria-hidden="true"
        className="absolute top-5 bottom-5 left-5 w-px origin-top bg-linear-to-b from-primary to-brand-amber md:hidden"
        style={{ scaleY: reduce ? 1 : fill }}
      />

      {JOURNEY.map((s, i) => {
        const on = i < done;
        const Icon = s.icon;
        return (
          <li
            key={s.title}
            className="relative flex gap-4 md:flex-col md:items-center md:gap-5 md:text-center"
          >
            <span
              className={cn(
                "relative z-10 grid size-10 shrink-0 place-items-center rounded-full border transition-all duration-500",
                on
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_6px_color-mix(in_oklch,var(--brand-500)_16%,transparent)]"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              <Icon className="size-[18px]" aria-hidden="true" />
            </span>
            <span className="block">
              <span className="pf-eyebrow md:justify-center">
                <i>{pad(i + 1)}</i>
              </span>
              <span className="mt-1 block font-display text-base font-semibold text-foreground">
                {s.title}
              </span>
              <span className="mt-1 block max-w-64 text-sm leading-relaxed">
                {s.text}
              </span>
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
  // const osReduce = useReducedMotion();
  // const { reduceMotion } = useAppearance();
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
      <div className="mx-auto w-full max-w-[88rem] px-[clamp(1rem,4vw,3rem)] py-[clamp(4rem,9vw,8rem)]">
        {/* Header: asymmetric, left-aligned */}
        <header className="mb-[clamp(2.5rem,6vw,4.5rem)] grid items-end gap-[clamp(1.25rem,3vw,2.5rem)] lg:grid-cols-12">
          <div className="lg:col-span-7">
            <motion.div 
            {...reveal(0)}
             className="mb-5">
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full border-border bg-card/70 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] uppercase backdrop-blur"
              >
                <Award className="size-3.5" aria-hidden="true" />
                Our competitive advantage
              </Badge>
            </motion.div>
            <motion.h2
              {...reveal(0.06)}
              id="features-heading"
              className="pf-display text-[clamp(2.1rem,5.6vw,4.5rem)] leading-none font-bold tracking-[-0.03em] text-foreground"
            >
              Everything you need
              <br />
              <span style={{ color: "var(--pf-accent)" }}>to qualify.</span>
            </motion.h2>
          </div>
          <motion.div
            {...reveal(0.12)}
            className="flex flex-col items-start gap-5 lg:col-span-5 lg:items-end"
          >
            <p className="max-w-md text-[1.02rem] leading-relaxed lg:text-right">
              Comprehensive training, career support and industry connections, built to move
              your accounting career from enrolment to offer letter.
            </p>
          </motion.div>
        </header>

        {/* Showcase */}
        <Showcase />

        {/* Journey + benefits */}
        <motion.div {...reveal()} className="mt-[clamp(1.5rem,3vw,2.5rem)]">
          <div className="rounded-3xl border border-border bg-card p-6 md:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="pf-eyebrow mb-4">
                  <i>●</i> From enrolment to job offer
                </p>
                <h3 className="pf-display text-[clamp(1.6rem,3.6vw,2.75rem)] leading-[1.05] font-bold tracking-[-0.025em] text-foreground">
                  We&rsquo;ve got you{" "}
                  <span style={{ color: "var(--pf-accent)" }}>covered.</span>
                </h3>
              </div>
              <Link
                href="/courses"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "self-start rounded-full md:self-auto",
                )}
              >
                Start learning
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <Journey />

            <Separator className="mt-10" />

            <ul aria-label="Key benefits" className="mt-6 flex list-none flex-wrap gap-2.5 p-0">
              {BENEFITS.map((b) => (
                <li key={b}>
                  <Badge
                    variant="secondary"
                    className="gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold"
                  >
                    <Check className="size-4 text-success" aria-hidden="true" />
                    {b}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* Ledger stats: no boxes, hairline dividers */}
        <div className="pf-ledger mt-[clamp(2.5rem,6vw,5rem)]" aria-hidden="true" />
        <dl aria-label="Platform statistics" className="grid grid-cols-2 md:grid-cols-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              {...reveal(i * 0.07)}
              className="flex flex-col-reverse gap-3 border-l border-border py-8 pl-5 md:py-10"
            >
              <dd className="pf-display m-0 text-[clamp(2.4rem,5.4vw,4.5rem)] leading-none font-bold tracking-[-0.04em] text-foreground">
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