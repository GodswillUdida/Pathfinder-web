import type { Metadata } from "next";
import { ProgramDetailView } from "@/features/catalog/components/ProgramDetailView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: "Programme · " + slug.replace(/-/g, " "), description: "Explore this Accountant Pathfinder learning programme and its courses." };
}

export default async function ProgramDetailPage({ params }: Props) {
  const { slug } = await params;
  return <section className="page-container section-y"><ProgramDetailView slug={slug} /></section>;
}
