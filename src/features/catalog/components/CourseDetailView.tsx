"use client";

// src/features/catalog/components/CourseDetailView.tsx

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Layers,
  Play,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

import { Button } from "@/components/ui cpoy 1/button";
import { useAuth } from "@/context/AuthContext";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import { courseApi } from "@/lib/courses";
import { levelLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart.store";
import type { CoursePublicDetail } from "@/types/catalog";

/* -------------------------------------------------------------------------- */
/* Shared surface classes                                                     */
/* -------------------------------------------------------------------------- */

/** Frosted outer surface. Inner media and tier cards use `rounded-lg`. */
const GLASS =
  "rounded-2xl border border-border/80 bg-card/75 ring-1 ring-inset ring-white/10 backdrop-blur-xl";

/** Visible, token-based keyboard focus. */
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/* -------------------------------------------------------------------------- */
/* Formatting                                                                 */
/* -------------------------------------------------------------------------- */

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) {
    return "Self-paced";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;

  return `${minutes}m`;
}

function formatPrice(price: string | number, currency: string): string {
  const amount = Number(price);

  if (!Number.isFinite(amount)) return "Price unavailable";

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-NG")}`;
  }
}

function formatAccessDuration(days: number | null | undefined): string {
  return days && days > 0 ? `${days} days` : "Lifetime";
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/* -------------------------------------------------------------------------- */
/* Preview URL handling                                                       */
/* -------------------------------------------------------------------------- */

type PreviewSource =
  | { type: "embed"; src: string }
  | { type: "video"; src: string }
  | null;

function getPreviewSource(value: string | null | undefined): PreviewSource {
  if (!value?.trim()) return null;

  let url: URL;

  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  // Only allow HTTPS media sources.
  if (url.protocol !== "https:") return null;

  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  const pathname = url.pathname;

  // YouTube
  if (hostname === "youtube.com" || hostname === "m.youtube.com") {
    let videoId: string | null = null;

    if (pathname === "/watch") {
      videoId = url.searchParams.get("v");
    } else if (pathname.startsWith("/embed/")) {
      videoId = pathname.split("/")[2] ?? null;
    } else if (pathname.startsWith("/shorts/")) {
      videoId = pathname.split("/")[2] ?? null;
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        type: "embed",
        src: `https://www.youtube-nocookie.com/embed/${videoId}`,
      };
    }

    return null;
  }

  // Short YouTube URLs
  if (hostname === "youtu.be") {
    const videoId = pathname.split("/").filter(Boolean)[0];

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        type: "embed",
        src: `https://www.youtube-nocookie.com/embed/${videoId}`,
      };
    }

    return null;
  }

  // Vimeo
  if (hostname === "vimeo.com" || hostname === "player.vimeo.com") {
    const videoId = pathname.split("/").filter(Boolean).pop();

    if (videoId && /^\d+$/.test(videoId)) {
      return {
        type: "embed",
        src: `https://player.vimeo.com/video/${videoId}`,
      };
    }

    return null;
  }

  // Bunny Stream
  if (hostname === "iframe.mediadelivery.net") {
    if (pathname.startsWith("/embed/")) {
      return {
        type: "embed",
        src: url.toString(),
      };
    }

    return null;
  }

  // Direct video files
  if (/\.(mp4|webm|ogv|ogg)$/i.test(pathname)) {
    return {
      type: "video",
      src: url.toString(),
    };
  }

  return null;
}

/** Adds an autoplay flag once the learner has chosen to play the preview. */
function withAutoplay(src: string): string {
  try {
    const url = new URL(src);
    url.searchParams.set(
      "autoplay",
      url.hostname.includes("mediadelivery") ? "true" : "1",
    );
    return url.toString();
  } catch {
    return src;
  }
}

/* -------------------------------------------------------------------------- */
/* Preview player (docked in the enrollment card)                             */
/* -------------------------------------------------------------------------- */

/**
 * Click-to-load preview. The third-party iframe is mounted only after the
 * learner asks for it, so the page loads no external player by default and the
 * 16:9 frame never changes size.
 */
function CoursePreview({
  url,
  thumbnail,
  title,
}: {
  url: string | null | undefined;
  thumbnail: string | null | undefined;
  title: string;
}) {
  const preview = useMemo(() => getPreviewSource(url), [url]);
  const [playing, setPlaying] = useState(false);

  if (!preview) return null;

  return (
    <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
      {playing && preview.type === "embed" ? (
        <iframe
          src={withAutoplay(preview.src)}
          title={`${title} course preview`}
          className="absolute inset-0 size-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : playing && preview.type === "video" ? (
        <video
          className="absolute inset-0 size-full bg-black object-contain"
          controls
          autoPlay
          playsInline
          poster={thumbnail || undefined}
          aria-label={`${title} course preview`}
        >
          <source src={preview.src} />
          Your browser does not support embedded video.
        </video>
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play preview of ${title}`}
          className={cn("group absolute inset-0 block size-full", FOCUS_RING)}
        >
          {thumbnail ? (
            <Image
              src={thumbnail}
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 380px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center">
              <BookOpen
                className="size-10 text-muted-foreground"
                strokeWidth={1.2}
                aria-hidden
              />
            </span>
          )}

          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-12 place-items-center rounded-full bg-background/80 text-foreground ring-1 ring-inset ring-white/20 backdrop-blur-md transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none">
              <Play className="size-5 translate-x-px fill-current" aria-hidden />
            </span>
          </span>

          <span className="absolute bottom-2 left-2 rounded-md bg-background/80 px-2 py-1 text-xs font-medium text-foreground backdrop-blur-md">
            Watch preview
          </span>
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Loading and unavailable states                                             */
/* -------------------------------------------------------------------------- */

function CourseUnavailable({ basePath }: { basePath: string }) {
  return (
    <div
      className={cn(
        GLASS,
        "mx-auto flex min-h-96 max-w-xl flex-col items-center justify-center px-6 py-16 text-center",
      )}
    >
      <h1 className="font-display text-title font-semibold tabular-nums text-foreground">
        This course isn’t available.
      </h1>

      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
        It may have been unpublished or archived, or the link you followed may
        be incorrect.
      </p>

      <Link
        href={basePath}
        className={cn(
          "mt-6 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border/80 bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted",
          FOCUS_RING,
        )}
      >
        <ArrowLeft className="size-4" aria-hidden />
        Browse all courses
      </Link>
    </div>
  );
}

/** Mirrors the loaded layout so the page does not shift when data arrives. */
function CourseDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl motion-safe:animate-pulse"
      aria-busy="true"
      aria-label="Loading course"
    >
      <div className="h-5 w-28 rounded-md bg-secondary" />

      {/* Hero */}
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div>
          <div className="flex gap-2">
            <div className="h-7 w-24 rounded-md bg-secondary" />
            <div className="h-7 w-32 rounded-md bg-secondary/70" />
          </div>
          <div className="mt-4 h-12 max-w-xl rounded-md bg-secondary" />
          <div className="mt-3 h-12 max-w-md rounded-md bg-secondary" />
          <div className="mt-5 h-4 max-w-lg rounded bg-secondary/70" />
          <div className="mt-2 h-4 max-w-md rounded bg-secondary/70" />
          <div className="mt-6 h-12 rounded-lg bg-secondary/50" />
        </div>

        <div className="rounded-2xl border border-border/80 bg-card/75 p-1.5">
          <div className="aspect-video rounded-lg bg-secondary" />
        </div>
      </div>

      {/* Body */}
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="h-7 w-48 rounded-md bg-secondary" />
          <div className="mt-6 space-y-px overflow-hidden rounded-xl border border-border/80">
            <div className="h-16 bg-secondary/70" />
            <div className="h-16 bg-secondary/50" />
            <div className="h-16 bg-secondary/50" />
            <div className="h-16 bg-secondary/50" />
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card/75 p-2">
          <div className="aspect-video rounded-lg bg-secondary" />
          <div className="space-y-3 p-3 sm:p-4">
            <div className="h-9 w-36 rounded-md bg-secondary" />
            <div className="h-16 rounded-lg bg-secondary/70" />
            <div className="h-16 rounded-lg bg-secondary/50" />
            <div className="h-11 rounded-lg bg-secondary" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main component                                                             */
/* -------------------------------------------------------------------------- */

export function CourseDetailView({
  slug,
  basePath = "/courses",
}: {
  slug: string;
  basePath?: string;
}) {
  const router = useRouter();

  const addItem = useCart((state) => state.addItem);
  const removeItem = useCart((state) => state.removeItem);
  const cartItems = useCart((state) => state.items);

  const { isAuthenticated, hydrated } = useAuth();

  const [selectedPricingId, setSelectedPricingId] = useState("");

  const query = useQuery({
    queryKey: ["catalog", "course", slug],
    queryFn: () => courseApi.getByCourseSlug(slug),
    staleTime: 60_000,
    retry: (count, error) =>
      count < 2 &&
      !(error instanceof Error && /404|not found/i.test(error.message)),
  });

  const enrollmentsQuery = useQuery({
    queryKey: ["learner", "course-access", slug],
    queryFn: () => enrollmentApi.listMine({ limit: 20, offset: 0 }),
    enabled: hydrated && isAuthenticated,
    staleTime: 30_000,
  });

  if (query.isPending) {
    return <CourseDetailSkeleton />;
  }

  if (query.isError) {
    const error = query.error as { status?: number; message?: string };

    if (
      error.status === 404 ||
      error.message?.toLowerCase().includes("not found")
    ) {
      return <CourseUnavailable basePath={basePath} />;
    }

    return (
      <div
        className={cn(
          GLASS,
          "mx-auto flex min-h-80 max-w-xl flex-col items-center justify-center px-6 py-16 text-center",
        )}
      >
        <h1 className="font-display text-title font-semibold tabular-nums text-foreground">
          We couldn’t load this course.
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Check your connection and try again.
        </p>

        <Button
          className="mt-6"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw
            className={cn("size-4", query.isFetching && "animate-spin")}
            aria-hidden
          />
          Try again
        </Button>
      </div>
    );
  }

  const course = query.data?.data as CoursePublicDetail | undefined;

  if (!course || course.status !== "PUBLISHED") {
    return <CourseUnavailable basePath={basePath} />;
  }

  const activePricings = course.pricings.filter((pricing) => pricing.isActive);

  const selectedPricing =
    activePricings.find((pricing) => pricing.id === selectedPricingId) ??
    activePricings[0];

  const ownedEnrollment = enrollmentsQuery.data?.data?.find(
    (item) => item.course.id === course.id && item.hasAccess,
  );

  const existingCourseItem = cartItems.find(
    (item) => item.courseId === course.id,
  );

  const cartContainsSelectedPricing = cartItems.some(
    (item) => item.pricingId === selectedPricing?.id,
  );

  const totalLessons = course.modules.reduce(
    (sum, module) => sum + module.topics.length,
    0,
  );

  const hasTags = (course.tags?.length ?? 0) > 0;

  function addSelectedPricing() {
    if (!selectedPricing || !course) return;

    if (cartContainsSelectedPricing) {
      router.push("/cart");
      return;
    }

    if (existingCourseItem) {
      removeItem(existingCourseItem.pricingId);
    }

    addItem({
      courseId: course.id,
      pricingId: selectedPricing.id,
      title: course.title,
      thumbnail: course.thumbnail,
      price: Number(selectedPricing.price),
      currency: selectedPricing.currency,
      durationSeconds: course.totalDurationSeconds,
      instructor: null,
    });

    router.push("/cart");
  }

  return (
    <div className="mx-auto max-w-6xl">
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                               */}
      {/* ------------------------------------------------------------------ */}
      <section aria-labelledby="course-title">
        <Link
          href={basePath}
          className={cn(
            "group inline-flex min-h-9 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
            FOCUS_RING,
          )}
        >
          <ArrowLeft
            className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none"
            aria-hidden
          />
          All courses
        </Link>

        <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <header className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-border/80 bg-card/75 px-2.5 py-1 text-xs font-medium text-foreground">
                {levelLabel(course.level)}
              </span>

              {course.code && (
                <span className="rounded-md border border-border/80 bg-background px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
                  {course.code}
                </span>
              )}

              {course.programs.map(({ program }) => (
                <Link
                  key={program.id}
                  href={`/programs/${program.slug}`}
                  className={cn(
                    "inline-flex min-h-7 items-center rounded-md border border-(--pf-accent)/30 bg-(--pf-accent)/10 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-(--pf-accent)/20",
                    FOCUS_RING,
                  )}
                >
                  {program.title}
                </Link>
              ))}
            </div>

            <h1
              id="course-title"
              className="mt-4 font-display text-headline tabular-nums text-balance text-foreground"
            >
              {course.title}
            </h1>

            {course.description && (
              <p className="mt-4 line-clamp-4 max-w-xl whitespace-pre-line text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg sm:leading-8">
                {course.description}
              </p>
            )}

            {hasTags && (
              <ul
                className="mt-5 flex flex-wrap gap-2"
                aria-label="Course topics"
              >
                {course.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-md border border-border/80 bg-background px-2.5 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}

            {/* Telemetry */}
            <ul className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border/80 pt-4 text-sm font-medium text-muted-foreground">
              <li className="inline-flex items-center gap-2">
                <Clock3 className="size-4" aria-hidden />
                <span className="tabular-nums">
                  {formatDuration(course.totalDurationSeconds)}
                </span>
              </li>

              <li className="inline-flex items-center gap-2">
                <Layers className="size-4" aria-hidden />
                <span className="tabular-nums">
                  {plural(course.modules.length, "module")}
                </span>
                {totalLessons > 0 && (
                  <span className="tabular-nums">
                    , {plural(totalLessons, "lesson")}
                  </span>
                )}
              </li>

              {course.issuesCertificate && (
                <li className="inline-flex items-center gap-2 text-foreground">
                  <Award
                    className="size-4 text-(--pf-accent)"
                    aria-hidden
                  />
                  Certificate on completion
                </li>
              )}
            </ul>
          </header>

          {/* Framed thumbnail */}
          <div className="relative isolate">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-4 -z-10 rounded-2xl bg-(--pf-accent)/15 blur-2xl"
            />

            <div className={cn(GLASS, "p-1.5")}>
              <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
                {course.thumbnail ? (
                  <Image
                    src={course.thumbnail}
                    alt={`${course.title} course thumbnail`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center">
                    <BookOpen
                      className="size-14 text-muted-foreground"
                      strokeWidth={1.2}
                      aria-hidden
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Reading column and enrollment dock                                 */}
      {/* ------------------------------------------------------------------ */}
      <div className="mt-10 grid items-start gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Syllabus */}
        <section className="min-w-0" aria-labelledby="syllabus-heading">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/80 pb-4">
            <h2
              id="syllabus-heading"
              className="font-display text-title font-semibold tabular-nums text-foreground"
            >
              Course curriculum
            </h2>

            {course.modules.length > 0 && (
              <p className="text-sm tabular-nums text-muted-foreground">
                {plural(course.modules.length, "module")}, {" "}
                {plural(totalLessons, "lesson")}
              </p>
            )}
          </div>

          {course.modules.length > 0 ? (
            <div className="mt-6 divide-y divide-border/80 overflow-hidden rounded-xl border border-border/80 bg-card/40">
              {course.modules.map((module, moduleIndex) => {
                const moduleNumber = module.position ?? moduleIndex + 1;

                return (
                  <details
                    key={module.id}
                    open={moduleIndex === 0}
                    className="group"
                  >
                    <summary
                      className={cn(
                        "flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-muted/40 focus-visible:ring-inset sm:px-5 [&::-webkit-details-marker]:hidden",
                        FOCUS_RING,
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/80 bg-background font-display text-sm font-semibold tabular-nums text-foreground">
                          {String(moduleNumber).padStart(2, "0")}
                        </span>

                        <div className="min-w-0">
                          <span className="block font-semibold text-foreground">
                            {module.title}
                          </span>

                          <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
                            {plural(module.topics.length, "lesson")},{" "}
                            {formatDuration(module.totalDurationSeconds)}
                          </span>
                        </div>
                      </div>

                      <ChevronDown
                        className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                        aria-hidden
                      />
                    </summary>

                    <ol className="divide-y divide-border/80 border-t border-border/80 bg-muted/20">
                      {module.topics.map((topic, topicIndex) => (
                        <li
                          key={topic.id}
                          className="flex min-h-12 items-center justify-between gap-4 px-4 py-3 text-sm sm:px-5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <PlayCircle
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden
                            />

                            <span className="w-9 shrink-0 font-display text-xs font-medium tabular-nums text-muted-foreground">
                              {moduleNumber}.{topic.position ?? topicIndex + 1}
                            </span>

                            <span className="min-w-0 text-foreground">
                              {topic.title}
                            </span>
                          </div>

                          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                            {formatDuration(topic.durationSeconds)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </details>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-border/80 bg-card/40 px-6 py-10 text-center text-sm text-muted-foreground">
              The detailed course syllabus will appear here once published.
            </div>
          )}
        </section>

        {/* Enrollment dock */}
        <aside
          aria-label="Enrollment"
          className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
        >
          <div className={cn(GLASS, "p-2")}>
            <CoursePreview
              key={course.videoPreview ?? "no-preview"}
              url={course.videoPreview}
              thumbnail={course.thumbnail}
              title={course.title}
            />

            <div className="p-3 sm:p-4">
              {ownedEnrollment ? (
                <div className="rounded-lg border border-success/30 bg-success/5 p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                    <Check className="size-3.5" aria-hidden />
                    Enrolled and active
                  </span>

                  <h2 className="mt-2 font-display text-lg font-semibold tabular-nums text-foreground">
                    You already have access
                  </h2>

                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Continue this course from your learner workspace.
                  </p>

                  <Link
                    href={`/learn/${course.slug}`}
                    className={cn(
                      "pf-cta mt-4 flex min-h-11 w-full items-center justify-center gap-2",
                      FOCUS_RING,
                    )}
                  >
                    Continue learning
                  </Link>
                </div>
              ) : (
                <>
                  {/* Selected price */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-muted-foreground">
                        {activePricings.length > 1
                          ? "Select an access plan"
                          : "Course access"}
                      </p>

                      {selectedPricing && (
                        <p className="mt-1 font-display text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                          {selectedPricing.isFree
                            ? "Free"
                            : formatPrice(
                                selectedPricing.price,
                                selectedPricing.currency,
                              )}
                        </p>
                      )}
                    </div>

                    {selectedPricing && (
                      <span className="shrink-0 rounded-md border border-border/80 bg-background/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        {formatAccessDuration(
                          selectedPricing.accessDurationDays,
                        )}
                      </span>
                    )}
                  </div>

                  {/* Pricing tiers */}
                  {activePricings.length > 0 ? (
                    <fieldset className="mt-4 space-y-2">
                      <legend className="sr-only">
                        Choose an access option
                      </legend>

                      {activePricings.map((pricing) => {
                        const isSelected = selectedPricing?.id === pricing.id;

                        const durationText = pricing.accessDurationDays
                          ? `${pricing.accessDurationDays} days access`
                          : "Lifetime access";

                        return (
                          <label
                            key={pricing.id}
                            className={cn(
                              "flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-lg border p-3.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
                              isSelected
                                ? "border-(--pf-accent) bg-(--pf-accent)/10"
                                : "border-border/80 bg-background/60 hover:bg-muted/50",
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <input
                                type="radio"
                                name="course-pricing"
                                value={pricing.id}
                                checked={isSelected}
                                onChange={() =>
                                  setSelectedPricingId(pricing.id)
                                }
                                className="peer sr-only"
                              />

                              <span
                                aria-hidden
                                className={cn(
                                  "grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                                  isSelected
                                    ? "border-(--pf-accent)"
                                    : "border-border",
                                )}
                              >
                                <span
                                  className={cn(
                                    "size-2 rounded-full transition-opacity",
                                    isSelected
                                      ? "bg-(--pf-accent) opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                              </span>

                              <span className="min-w-0">
                                <span className="block font-medium text-foreground">
                                  {pricing.name || durationText}
                                </span>

                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {durationText}
                                </span>
                              </span>
                            </span>

                            <span className="shrink-0 font-display text-sm font-semibold tabular-nums text-foreground">
                              {pricing.isFree
                                ? "Free"
                                : formatPrice(
                                    pricing.price,
                                    pricing.currency,
                                  )}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  ) : (
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                      Pricing is not currently available for this course.
                      Contact our admissions team for details.
                    </p>
                  )}

                  {/* Cart action */}
                  {selectedPricing &&
                    (!isAuthenticated || enrollmentsQuery.isSuccess) && (
                      <Button
                        size="lg"
                        className="pf-cta mt-5 min-h-11 w-full justify-center"
                        onClick={addSelectedPricing}
                      >
                        <ShoppingBag className="size-4" aria-hidden />

                        {cartContainsSelectedPricing
                          ? "Proceed to cart"
                          : existingCourseItem
                            ? "Update plan in cart"
                            : "Add to cart"}
                      </Button>
                    )}

                  {isAuthenticated && enrollmentsQuery.isPending && (
                    <p
                      className="mt-5 text-center text-xs text-muted-foreground"
                      role="status"
                    >
                      Verifying existing course access…
                    </p>
                  )}

                  {isAuthenticated && enrollmentsQuery.isError && (
                    <div className="mt-5 space-y-2 text-center">
                      <p className="text-xs text-destructive" role="alert">
                        We couldn’t verify your existing course access.
                        Refresh and try again before purchasing.
                      </p>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void enrollmentsQuery.refetch()}
                        disabled={enrollmentsQuery.isFetching}
                      >
                        <RefreshCw
                          className={cn(
                            "size-3.5",
                            enrollmentsQuery.isFetching && "animate-spin",
                          )}
                          aria-hidden
                        />
                        Verify access again
                      </Button>
                    </div>
                  )}

                  {/* Course benefits */}
                  <ul className="mt-5 space-y-2.5 border-t border-border/80 pt-4 text-xs text-muted-foreground">
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-(--pf-accent)"
                        aria-hidden
                      />
                      <span>Online course access after successful checkout</span>
                    </li>

                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-(--pf-accent)"
                        aria-hidden
                      />
                      <span>Self-paced study with progress tracking</span>
                    </li>

                    {course.issuesCertificate && (
                      <li className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 size-4 shrink-0 text-(--pf-accent)"
                          aria-hidden
                        />
                        <span>
                          Certificate eligibility on successful completion
                        </span>
                      </li>
                    )}
                  </ul>

                  {/* Cohort disclosure */}
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden
                    />

                    <p>
                      Purchasing a standalone course provides online course
                      access only. It does not automatically enrol you in a
                      physical Pathfinder cohort.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}