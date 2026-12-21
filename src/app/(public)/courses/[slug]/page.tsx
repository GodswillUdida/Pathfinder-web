// src/app/courses/[slug]/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CourseDetailView } from "@/features/catalog/components/CourseDetailView";

type Props = {
  params: Promise<{ slug: string }>;
};

function formatSlugTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => {
      // Preserve common accounting acronyms in uppercase
      if (["ican", "ats", "sage", "ifrs", "erp", "vat", "tax"].includes(word.toLowerCase())) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const courseName = formatSlugTitle(slug);
  const title = `${courseName} — Syllabus & Fees · Accountant Pathfinder`;
  const description = `Explore the full curriculum, learning duration, access plans, and enrolment options for ${courseName} at Accountant Pathfinder.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "Accountant Pathfinder",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function CourseDetailContent({ params }: Props) {
  const { slug } = await params;
  const fallbackTitle = formatSlugTitle(slug);

  return (
    <div className="min-h-[calc(100vh-var(--nav-h))] bg-background">
      {/* Minimalist Top Breadcrumb Bar */}
      <div className="border-b border-border/80 bg-card/40">
        <nav
          aria-label="Breadcrumb"
          className="page-container flex h-12 items-center gap-2 font-mono text-xs text-muted-foreground"
        >
          <Link
            href="/courses"
            className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
          >
            Courses
          </Link>
          <ChevronRight className="size-3.5 shrink-0 opacity-60" aria-hidden />
          <span className="truncate font-medium text-foreground" aria-current="page">
            {fallbackTitle}
          </span>
        </nav>
      </div>

      {/* Main Detail Canvas */}
      <section className="page-container py-8 sm:py-12">
        <CourseDetailView slug={slug} />
      </section>
    </div>
  );
}

export default function CourseDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading label="Loading course syllabus…" />}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}
