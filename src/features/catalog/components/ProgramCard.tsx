import Image from "next/image";
import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import type { ProgramCatalogItem } from "@/types/catalog";

export function ProgramCard({ program }: { program: ProgramCatalogItem }) {
  const courseCount = program._count.courses;

  return (
    <article className="group relative flex h-full flex-col border-b border-border py-6">
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-secondary">
        {program.image ? (
          <Image
            src={program.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            unoptimized
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            <GraduationCap className="size-9" aria-hidden />
          </div>
        )}
      </div>

      <h2 className="mt-4 text-xl font-semibold leading-snug tracking-tight text-foreground">
        <Link
          href={`/programs/${program.slug}`}
          className="rounded-sm transition-colors after:absolute after:inset-0 after:rounded-xl group-hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {program.title}
        </Link>
      </h2>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{program.description}</p>

      <div className="mt-auto flex items-center justify-between gap-4 pt-6 text-sm">
        <span className="text-muted-foreground">
          {courseCount} {courseCount === 1 ? "course" : "courses"}
        </span>
        <ArrowRight
          className="size-4 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
          aria-hidden
        />
      </div>
    </article>
  );
}