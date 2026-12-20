"use client";

// src/components/marketing/home/hero/HeroStage.tsx
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Laptop,
  Pause,
  Play,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useCalm } from "@/hooks/use-calm";
import { cn } from "@/lib/utils";
import { useHeroSlides, type HeroCard } from "./useHeroSlides";

const SLIDE_MS = 7000;

const ROUTES: {
  code: string;
  icon: LucideIcon;
  title: string;
  body: string;
  href: string;
  cta: string;
}[] = [
  {
    code: "MODE 01",
    icon: Laptop,
    title: "Online courses",
    body: "Pick a course, choose your access plan, and master the syllabus at your own pace.",
    href: "/courses",
    cta: "Browse courses",
  },
  {
    code: "MODE 02",
    icon: Users,
    title: "Physical classes",
    body: "Apply to join a structured Lagos cohort with live lecturers and peer accountability.",
    href: "/apply",
    cta: "Start application",
  },
];

const FALLBACK_ICON: Record<HeroCard["kind"], LucideIcon> = {
  offer: Users,
  course: BookOpen,
  programme: GraduationCap,
};

/** Architectural T-Account Split Console */
function RoutesSlide() {
  return (
    <div className="flex h-full min-h-[430px] flex-col justify-between rounded-xl border border-border bg-card p-6 sm:min-h-[470px] sm:p-8">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-(--pf-accent)">
            DELIVERY ARCHITECTURE
          </span>
          <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Choose how you want to learn
          </h2>
        </div>
        <span className="rounded-sm border border-border bg-muted/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          T-LEDGER
        </span>
      </div>

      {/* Double-entry T-Account Columns */}
      <div className="my-auto grid flex-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {ROUTES.map((route, index) => (
          <div
            key={route.title}
            className={cn(
              "flex flex-col justify-between py-6",
              index === 0 ? "sm:pr-7" : "sm:pl-7",
            )}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-medium text-muted-foreground">
                  {route.code}
                </span>
                <span className="grid size-9 place-items-center rounded-md border border-border bg-background text-(--pf-accent)">
                  <route.icon className="size-4" aria-hidden />
                </span>
              </div>

              <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-foreground">
                {route.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {route.body}
              </p>
            </div>

            <Link
              href={route.href}
              className="group mt-7 inline-flex items-center justify-between border-t border-border pt-3.5 text-sm font-semibold text-foreground transition-colors hover:text-(--pf-accent)"
            >
              <span>{route.cta}</span>
              <ArrowUpRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </Link>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3.5 font-mono text-[11px] text-muted-foreground">
        <span>FLEXIBLE SWITCHING</span>
        <span>SYNCHRONIZED SYLLABUS</span>
      </div>
    </div>
  );
}

/** Full-Bleed Editorial Visual Stage with High-Contrast Bottom Dock */
function CardSlide({ card, isActive }: { card: HeroCard; isActive: boolean }) {
  const Fallback = FALLBACK_ICON[card.kind];

  return (
    <article className="group relative flex h-full min-h-[430px] flex-col justify-end overflow-hidden rounded-xl border border-border bg-brand-950 sm:min-h-[470px]">
      {/* Full-bleed dynamic image with subtle Ken Burns motion */}
      {card.image ? (
        <Image
          src={card.image}
          alt=""
          fill
          priority={isActive}
          sizes="(max-width: 1024px) 100vw, 50vw"
          unoptimized
          className={cn(
            "object-cover object-center motion-safe:transition-transform motion-safe:duration-[7000ms] motion-safe:ease-out",
            isActive ? "scale-100" : "scale-105",
          )}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-linear-to-br from-brand-700 via-brand-900 to-brand-950 text-white">
          <Fallback className="size-20 opacity-20" aria-hidden />
        </div>
      )}

      {/* Calibrated Editorial Scrim — keeps top photo vibrant while guaranteeing 100% text contrast at bottom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/95 via-black/45 to-black/15"
      />

      {/* Top Architectural Status Pill */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5 sm:p-6">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md",
            card.kind === "offer"
              ? "bg-brand-amber text-brand-950"
              : "border border-white/20 bg-black/55 text-white",
          )}
        >
          {card.tag}
        </span>

        {card.meta.length > 0 ? (
          <span className="hidden rounded-sm border border-white/15 bg-black/45 px-2.5 py-1 font-mono text-[11px] text-white/85 backdrop-blur-md sm:inline-block">
            {card.meta.join(" · ")}
          </span>
        ) : null}
      </div>

      {/* Bottom High-Contrast Editorial Overlay */}
      <div className="relative z-10 p-6 sm:p-8">
        {card.meta.length > 0 ? (
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-white/75 sm:hidden">
            {card.meta.join(" · ")}
          </p>
        ) : null}

        <h3 className="font-display text-2xl font-semibold leading-tight tracking-tight text-white sm:text-[1.75rem]">
          <Link
            href={card.href}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand-amber"
          >
            {card.title}
          </Link>
        </h3>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-4">
          <div>
            {card.price ? (
              <p className="font-mono text-xl font-semibold tracking-tight text-white tabular-nums sm:text-2xl">
                {card.price}
              </p>
            ) : null}
            {card.note ? (
              <p className="mt-0.5 text-xs text-white/75">{card.note}</p>
            ) : null}
          </div>

          <span
            aria-hidden
            className="inline-flex items-center gap-1.5 rounded-sm bg-white px-4 py-2 text-xs font-semibold text-brand-950 transition-transform duration-200 group-hover:translate-x-0.5"
          >
            {card.cta}
            <ArrowUpRight className="size-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}

export function HeroStage() {
  const slides = useHeroSlides();
  const calm = useCalm();
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [pointerInside, setPointerInside] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);

  const count = slides.length;
  const active = Math.min(index, count - 1);
  const multiple = count > 1;
  const autoplay = multiple && !calm;
  const engaged = pointerInside || focusWithin;
  const running = autoplay && !userPaused && !engaged;

  const go = useCallback((to: number) => setIndex(((to % count) + count) % count), [count]);
  const next = useCallback(() => go(active + 1), [go, active]);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Learning routes and current offers"
      className="@container"
      onPointerEnter={() => setPointerInside(true)}
      onPointerLeave={() => setPointerInside(false)}
      onFocusCapture={() => setFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false);
      }}
    >
      {/* Stacked Cross-Fade Stage */}
      <div className="grid" aria-live={running ? "off" : "polite"}>
        {slides.map((slide, i) => {
          const isCurrent = i === active;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!isCurrent}
              inert={!isCurrent}
              className={cn(
                "col-start-1 row-start-1 min-w-0 motion-safe:transition-opacity motion-safe:duration-500",
                isCurrent ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              {slide.kind === "routes" ? (
                <RoutesSlide />
              ) : (
                <CardSlide card={slide.card} isActive={isCurrent} />
              )}
            </div>
          );
        })}
      </div>

      {/* Architectural Progress & Control Bar */}
      <div
        className={cn("mt-3.5 flex items-center gap-3", !multiple && "invisible")}
        aria-hidden={!multiple}
      >
        <p className="w-14 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </p>

        <div className="flex flex-1 items-center gap-1.5">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${i + 1} of ${count}`}
              aria-current={i === active}
              onClick={() => go(i)}
              className="group/tick flex h-11 min-w-0 flex-1 items-center"
            >
              <span className="relative block h-1 w-full overflow-hidden rounded-full bg-border transition-colors group-hover/tick:bg-muted-foreground/40">
                {i === active ? (
                  <span
                    key={active}
                    className={cn("absolute inset-0 rounded-full bg-(--pf-accent)", autoplay && "hero-progress")}
                    style={
                      autoplay
                        ? {
                            animationDuration: `${SLIDE_MS}ms`,
                            animationPlayState: running ? "running" : "paused",
                          }
                        : undefined
                    }
                    onAnimationEnd={autoplay ? next : undefined}
                  />
                ) : i < active ? (
                  <span className="absolute inset-0 rounded-full bg-(--pf-accent)/40" />
                ) : null}
              </span>
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center divide-x divide-border overflow-hidden rounded-md border border-border bg-card">
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(active - 1)}
            className="grid size-11 place-items-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>

          {autoplay ? (
            <button
              type="button"
              aria-label={userPaused ? "Resume automatic slides" : "Pause automatic slides"}
              onClick={() => setUserPaused((paused) => !paused)}
              className="grid size-11 place-items-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {userPaused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            </button>
          ) : null}

          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(active + 1)}
            className="grid size-8 place-items-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
