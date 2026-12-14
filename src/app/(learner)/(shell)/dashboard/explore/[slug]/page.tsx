import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CourseDetailView } from "@/features/catalog/components/CourseDetailView";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export default function LearnerCourseDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading variant="content" />}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}

async function CourseDetailContent({ params }: Props) {
  const { slug } = await params;

  return (
    <section className="mx-auto w-full max-w-6xl">
      <CourseDetailView
        slug={slug}
        basePath="/dashboard/explore"
      />
    </section>
  );
}