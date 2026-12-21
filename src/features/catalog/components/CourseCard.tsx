"use client";

// src/components/catalog/CourseCard.tsx

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Award, BookOpen, Clock3, Layers3 } from "lucide-react";

import type { CourseCatalogItem } from "@/types/catalog";
import {
  formatAccessDuration,
  formatLearningDuration,
  formatPrice,
  levelLabel,
  sortPricings,
} from "@/lib/format";
import { cn } from "@/lib/utils";

interface CourseCardProps {
  course: CourseCatalogItem;
  href: string;
  /** Reserve high image priority for likely LCP images. */
  priority?: boolean;
}

export function CourseCard({
  course,
  href,
  priority = false,
}: CourseCardProps) {
  const plans = sortPricings(course.pricings);
  const [selectedPricingId, setSelectedPricingId] = useState(
    plans[0]?.id ?? "",
  );

  const selectedPlan =
    plans.find((plan) => plan.id === selectedPricingId) ?? plans[0];
  const hasMultiplePlans = plans.length > 1;

  const learningDuration = formatLearningDuration(course.totalDurationSeconds);

  const programmes = course.programs
    .map((item) => item.program.title)
    .filter(Boolean);
  const primaryProgramme = programmes[0];
  const extraProgrammes = programmes.length - 1;

  const accessDuration = selectedPlan
    ? formatAccessDuration(selectedPlan.accessDurationDays)
    : null;

  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-2",
        "transition-[border-color,box-shadow] duration-200",
        "hover:border-foreground/30 hover:shadow-sm",
      )}
    >
      {/* Media: decorative, the title link below carries navigation */}
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-muted">
        {course.thumbnail ? (
          <Image
            src={course.thumbnail}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
            unoptimized
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-muted-foreground">
            <BookOpen className="size-9" strokeWidth={1.4} aria-hidden />
          </div>
        )}

        <span className="absolute bottom-2.5 left-2.5 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
          {levelLabel(course.level)}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-4 sm:px-3">
        <h2 className="font-display text-lg font-semibold leading-snug tracking-tight text-foreground">
          <Link
            href={href}
            className={cn(
              "line-clamp-2 rounded-sm outline-none transition-colors group-hover:text-primary",
              // Stretched link: whole card is one click target
              "after:absolute after:inset-0 after:rounded-xl",
              "focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring",
            )}
          >
            {course.title}
          </Link>
        </h2>

        {primaryProgramme && (
          <p
            className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
            title={programmes.join(", ")}
          >
            <Layers3 className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{primaryProgramme}</span>
            {extraProgrammes > 0 && (
              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-medium text-foreground">
                +{extraProgrammes}
              </span>
            )}
          </p>
        )}

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {course.description ||
            "Explore the course details and available learning options."}
        </p>

        {(learningDuration || course.issuesCertificate) && (
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-foreground/80">
            {learningDuration && (
              <li className="inline-flex items-center gap-1.5">
                <Clock3
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                {learningDuration}
              </li>
            )}
            {course.issuesCertificate && (
              <li className="inline-flex items-center gap-1.5">
                <Award
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                Certificate included
              </li>
            )}
          </ul>
        )}

        {/* Pricing */}
        <div className="mt-auto pt-5">
          <div className="rounded-lg bg-muted/60 p-3">
            {selectedPlan ? (
              <>
                {hasMultiplePlans && (
                  // Sits above the stretched link so it stays clickable
                  <fieldset className="relative z-10 mb-3">
                    <legend className="sr-only">Choose an access option</legend>

                    <div
                      className="grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-background p-1 ring-1 ring-border"
                    >
                      {plans.map((plan) => {
                        const label =
                          plan.name ||
                          formatAccessDuration(plan.accessDurationDays);

                        return (
                          <label key={plan.id} className="min-w-0 cursor-pointer">
                            <input
                              type="radio"
                              name={`pricing-${course.id}`}
                              value={plan.id}
                              checked={plan.id === selectedPlan.id}
                              onChange={() => setSelectedPricingId(plan.id)}
                              className="peer sr-only"
                            />
                            <span
                              className={cn(
                                "flex min-h-8 items-center justify-center truncate rounded px-2 text-xs font-medium",
                                "text-muted-foreground transition-colors hover:text-foreground",
                                "peer-checked:bg-primary peer-checked:text-primary-foreground",
                                "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background",
                              )}
                              title={label}
                            >
                              {label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0" aria-live="polite">
                    <p className="font-display text-2xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
                      {selectedPlan.isFree
                        ? "Free"
                        : formatPrice(selectedPlan.price, selectedPlan.currency)}
                    </p>
                    {accessDuration && (
                      <p className="mt-1.5 truncate text-xs text-muted-foreground">
                        {accessDuration} access
                      </p>
                    )}
                  </div>

                  <span
                    aria-hidden="true"
                    className="inline-flex min-h-10 shrink-0 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors group-hover:bg-primary/90"
                  >
                    View course
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    Pricing not available
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Open the course to get in touch.
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex min-h-10 shrink-0 items-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors group-hover:bg-muted"
                >
                  View course
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}