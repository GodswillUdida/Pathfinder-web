import type { Metadata } from "next";
import { CatalogBrowser } from "@/features/catalog/components/CatalogBrowser";

export const metadata: Metadata = { title: "Explore courses" };

export default function ExploreCoursesPage() {
  return <CatalogBrowser kind="courses" basePath="/dashboard/explore" />;
}
