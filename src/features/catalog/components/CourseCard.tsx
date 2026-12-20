import Image from "next/image";
import Link from "next/link";
import { Award, BookOpen, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CourseCatalogItem } from "@/types/catalog";
import {
  formatAccessDuration,
  formatLearningDuration,
  formatPrice,
  levelLabel,
  sortPricings,
} from "@/lib/format";

const VISIBLE_PLANS = 2;

export function CourseCard({ course, href }: { course: CourseCatalogItem; href: string }) {
  const plans = sortPricings(course.pricings);
  const visiblePlans = plans.slice(0, VISIBLE_PLANS);
  const hiddenPlans = plans.length - visiblePlans.length;
  const content = formatLearningDuration(course.totalDurationSeconds);
  const programmes = course.programs.map((item) => item.program.title).join(", ");

  return (
    // One link per card (stretched from the title) keeps the tab order and
    // screen-reader list clean. Nothing inside is nested interactive.
    <article className="group relative flex h-full min-w-0 flex-col border-b border-border py-6">
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-secondary">
        {course.thumbnail ? (
          <Image
            src={course.thumbnail}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            unoptimized
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-brand-600">
            <BookOpen className="size-9" aria-hidden />
          </div>
        )}
      </div>

      <div className="mt-4 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="shrink-0">
          {levelLabel(course.level)}
        </Badge>
        {programmes ? (
          <span className="truncate" title={programmes}>
            {programmes}
          </span>
        ) : null}
      </div>

      <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight text-foreground">
        <Link
          href={href}
          className="rounded-sm transition-colors after:absolute after:inset-0 after:rounded-xl group-hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {course.title}
        </Link>
      </h2>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{course.description}</p>

      {content || course.issuesCertificate ? (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {content ? (
            <li className="inline-flex items-center gap-1.5">
              <Clock3 className="size-3.5" aria-hidden />
              {content}
            </li>
          ) : null}
          {course.issuesCertificate ? (
            <li className="inline-flex items-center gap-1.5">
              <Award className="size-3.5" aria-hidden />
              Certificate on completion
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className="mt-auto pt-6">
        <div className="border-t border-border pt-4">
          {visiblePlans.length > 0 ? (
            <>
              <p className="text-xs text-muted-foreground">
                {plans.length === 1 ? "Access plan" : `${plans.length} access plans`}
              </p>
              <ul className="mt-3 space-y-3">
                {visiblePlans.map((plan, index) => (
                  <li key={plan.id} className="flex min-w-0 items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-foreground">{plan.name || "Course access"}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatAccessDuration(plan.accessDurationDays)}
                      </p>
                    </div>
                    <p
                      className={
                        index === 0
                          ? "shrink-0 text-lg font-semibold tabular-nums text-foreground"
                          : "shrink-0 text-sm font-medium tabular-nums text-muted-foreground"
                      }
                    >
                      {plan.isFree ? "Free" : formatPrice(plan.price, plan.currency)}
                    </p>
                  </li>
                ))}
              </ul>
              {hiddenPlans > 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {hiddenPlans} more {hiddenPlans === 1 ? "plan" : "plans"} on the course page
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Contact us for pricing details.</p>
          )}
        </div>
      </div>
    </article>
  );
}