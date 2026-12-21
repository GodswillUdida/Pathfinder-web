import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";
import { CatalogSkeleton } from "@/features/catalog/components/CatalogState";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Explore accounting courses and professional learning at Accountant Pathfinder.",
};

export default function CoursesPage() {
  return (
    <section className="page-container section-y">
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogBrowser kind="courses" />
      </Suspense>
    </section>
  );
}
