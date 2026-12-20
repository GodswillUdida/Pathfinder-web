import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";
import { CatalogSkeleton } from "@/features/catalog/components/CatalogState";

export const metadata: Metadata = {
  title: "Programmes",
  description: "Explore professional accounting and learning programmes at Accountant Pathfinder.",
};

export default function ProgramsPage() {
  return (
    <section className="page-container section-y">
      {/* CatalogBrowser reads useSearchParams, which requires a Suspense boundary. */}
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogBrowser kind="programs" />
      </Suspense>
    </section>
  );
}