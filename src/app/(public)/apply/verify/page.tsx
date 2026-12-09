import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyApplicantRegistrationForm } from "@/features/intake/components/VerifyApplicantRegistrationForm";

export const metadata: Metadata = {
  title: "Verify application email",
  description: "Verify your email address to finish creating your Pathfinder account.",
};

export default function VerifyApplicationPage() {
  return <Suspense fallback={<section className="page-container section-y"><div className="mx-auto h-80 max-w-xl animate-pulse rounded-xl bg-secondary" /></section>}><VerifyApplicantRegistrationForm /></Suspense>;
}
