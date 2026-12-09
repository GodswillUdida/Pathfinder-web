import type { Metadata } from "next";
import { CourseDetailView } from "@/features/catalog/components/CourseDetailView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: "Course · " + slug.replace(/-/g, " "),
    description: "Course details, curriculum and pricing from Accountant Pathfinder.",
  };
}

export default async function LearnerCourseDetailPage({ params }: Props) {
  const { slug } = await params;
  return <section className="mx-auto w-full max-w-6xl"><CourseDetailView slug={slug} basePath="/dashboard/explore" /></section>;
}
