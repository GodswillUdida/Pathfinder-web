import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";

export const metadata: Metadata = {
  title: "Courses",
  description: "Explore online courses and professional learning at Accountant Pathfinder.",
};

export default function CoursesPage() {
  return (
    <section className="page-container section-y">
      <CatalogBrowser kind="courses" />
    </section>
  );
}
