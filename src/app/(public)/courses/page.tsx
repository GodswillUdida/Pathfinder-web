import { Suspense } from "react";
import type { Metadata } from "next";
import { CourseDiscovery, CourseDiscoverySkeleton } from "@/features/catalog/components/CourseDiscovery";

export const metadata: Metadata = {
  title: "Courses",
  description: "Explore accounting courses and professional learning at Accountant Pathfinder.",
};

export default function CoursesPage() {
  return (
    <section className="page-container section-y">
      <Suspense fallback={<CourseDiscoverySkeleton />}>
        <CourseDiscovery />
      </Suspense>
    </section>
  );
}
