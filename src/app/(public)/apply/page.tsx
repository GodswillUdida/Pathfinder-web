import type { Metadata } from "next";
import { ApplicantApplicationForm } from "@/features/intake/components/ApplicantApplicationForm";

export const metadata: Metadata = {
  title: "Apply",
  description: "Apply to an Accountant Pathfinder programme and select your courses.",
};

type Props = {
  searchParams: Promise<{ programId?: string }>;
};

export default async function ApplyPage({ searchParams }: Props) {
  const { programId } = await searchParams;

  return (
    <section className="page-container section-y">
      <ApplicantApplicationForm initialProgramId={programId} />
    </section>
  );
}
