// src/app/(auth)/verify-email/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/auth/verify/VerifyEmailForm";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Enter the 6-digit code we sent to your email.",
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center">
        <div className="h-96 w-full max-w-[400px] animate-pulse rounded-3xl bg-secondary" /></div>}>
        <VerifyEmailForm />
    </Suspense>
  );
}