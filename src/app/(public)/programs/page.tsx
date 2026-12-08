import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";

export const metadata: Metadata = {
  title: "Programmes",
  description: "Explore professional accounting and learning programmes at Accountant Pathfinder.",
};

export default function ProgramsPage() {
  return (
    <section className="page-container section-y">
      <CatalogBrowser kind="programs" />
    </section>
  );
}
