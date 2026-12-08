// src/app/(auth)/login/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Pathfinder account.",
};

export default function LoginPage() {
  // useSearchParams (?next=, ?reason=, ?email=) requires a Suspense boundary
  return (
    <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-3xl bg-secondary" />}>
      <LoginForm />
    </Suspense>
  );
}