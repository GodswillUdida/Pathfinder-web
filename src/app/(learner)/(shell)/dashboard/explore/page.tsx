import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";
import { CatalogSkeleton } from "@/features/catalog/components/CatalogState";

export const metadata: Metadata = { title: "Explore courses" };

export default function ExploreCoursesPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogBrowser kind="courses" basePath="/dashboard/explore" />
    </Suspense>
  );
}