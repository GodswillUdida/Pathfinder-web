import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";
import { CatalogSkeleton } from "@/features/catalog/components/CatalogState";

export const metadata: Metadata = {
  title: "Courses",
  description: "Explore online courses and professional learning at Accountant Pathfinder.",
};

export default function CoursesPage() {
  return (
    <section className="page-container section-y">
      {/* CatalogBrowser reads useSearchParams, which requires a Suspense boundary. */}
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogBrowser kind="courses" />
      </Suspense>
    </section>
  );
}