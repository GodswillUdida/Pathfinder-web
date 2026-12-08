import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Set a new password for your Pathfinder account.",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><div className="h-96 w-full max-w-[400px] animate-pulse rounded-3xl bg-secondary" /></div>}>
      <AuthShell>
        <ResetPasswordForm />
      </AuthShell>
    </Suspense>
  );
}
