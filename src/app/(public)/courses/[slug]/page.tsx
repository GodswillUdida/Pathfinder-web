import { Suspense } from "react";
import type { Metadata } from "next";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CourseDetailView } from "@/features/catalog/components/CourseDetailView";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const courseName = slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    title: `${courseName} · Accountant Pathfinder`,
    description:
      "Course details, curriculum and pricing from Accountant Pathfinder.",
  };
}

async function CourseDetailContent({ params }: Props) {
  const { slug } = await params;

  return (
    <section className="page-container section-y">
      <CourseDetailView slug={slug} />
    </section>
  );
}

export default function CourseDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading label="Loading course details" />}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}
