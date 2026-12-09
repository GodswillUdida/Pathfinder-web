import type { Metadata } from "next";
import { ApplicantApplicationForm } from "@/features/intake/components/ApplicantApplicationForm";

export const metadata: Metadata = {
  title: "Apply",
  description: "Apply to an Accountant Pathfinder programme and select your courses.",
};

export default function ApplyPage() {
  return (
    <section className="page-container section-y">
      <ApplicantApplicationForm />
    </section>
  );
}
