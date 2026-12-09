import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyApplicantApplication } from "@/features/intake/components/VerifyApplicantApplication";

export const metadata: Metadata = {
  title: "Verify application",
  description: "Verify your email and finish creating your Pathfinder student account.",
};

export default function VerifyApplicationPage() {
  return (
    <section className="page-container section-y">
      <Suspense fallback={<div className="mx-auto h-96 max-w-xl animate-pulse border-y border-border bg-secondary/50" aria-label="Loading verification form" />}>
        <VerifyApplicantApplication />
      </Suspense>
    </section>
  );
}
