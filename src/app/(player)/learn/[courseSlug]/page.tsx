import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { CoursePlayer } from "@/features/learner/components/CoursePlayer";

type Props = {
  params: Promise<{ courseSlug: string }>;
};

async function CoursePlayerContent({ params }: Props) {
  const { courseSlug } = await params;
  return <CoursePlayer courseSlug={courseSlug} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading variant="player" label="Loading course player" />}>
      <CoursePlayerContent params={params} />
    </Suspense>
  );
}
