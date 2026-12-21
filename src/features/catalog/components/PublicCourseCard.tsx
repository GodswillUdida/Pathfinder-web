import Image from "next/image";
import Link from "next/link";
import { Award, ArrowUpRight, BookOpen, Clock3 } from "lucide-react";
import type { CourseCatalogItem } from "@/types/catalog";
import {
  formatAccessDuration,
  formatLearningDuration,
  formatPrice,
  levelLabel,
  sortPricings,
} from "@/lib/format";

export function PublicCourseCard({ course }: { course: CourseCatalogItem }) {
  const plans = sortPricings(course.pricings);
  const startingPlan = plans[0];
  const programmes = course.programs.map((item) => item.program.title).filter(Boolean);
  const learningDuration = formatLearningDuration(course.totalDurationSeconds);

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors duration-200 hover:border-primary/40 motion-reduce:transition-none">
      <Link
        href={`/courses/${course.slug}`}
        aria-label={`View ${course.title}`}
        className="absolute inset-0 z-10 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span className="sr-only">View course</span>
      </Link>

      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        {course.thumbnail ? (
          <Image
            src={course.thumbnail}
            alt=""
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1535px) 33vw, 25vw"
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-muted-foreground">
            <BookOpen className="size-9" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
            {levelLabel(course.level)}
          </span>
          {programmes.length > 0 ? (
            <span className="min-w-0 truncate text-xs text-muted-foreground" title={programmes.join(", ")}>
              {programmes.join(" · ")}
            </span>
          ) : null}
        </div>

        <h2 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-6 tracking-tight text-foreground">
          {course.title}
        </h2>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
          {course.description}
        </p>

        {learningDuration || course.issuesCertificate ? (
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {learningDuration ? (
              <li className="inline-flex items-center gap-1.5">
                <Clock3 className="size-3.5" aria-hidden="true" />
                {learningDuration}
              </li>
            ) : null}
            {course.issuesCertificate ? (
              <li className="inline-flex items-center gap-1.5">
                <Award className="size-3.5" aria-hidden="true" />
                Certificate
              </li>
            ) : null}
          </ul>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4 mt-5">
          <div className="min-w-0">
            {startingPlan ? (
              <>
                <p className="text-xs text-muted-foreground">
                  {startingPlan.isFree ? "Course access" : "Starting from"}
                </p>
                <p className="mt-1 truncate text-base font-semibold tabular-nums text-foreground">
                  {startingPlan.isFree ? "Free" : formatPrice(startingPlan.price, startingPlan.currency)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatAccessDuration(startingPlan.accessDurationDays)}
                  {plans.length > 1 ? ` · ${plans.length} options` : ""}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">View course for pricing</p>
            )}
          </div>
          <span className="pointer-events-none relative z-20 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
