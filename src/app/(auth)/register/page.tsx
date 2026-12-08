// src/app/(auth)/register/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register/RegisterForm";

export const metadata: Metadata = {
    title: "Create account",
    description: "Create your Pathfinder account and start your qualification journey.",
};

export default function RegisterPage() {
    return (
        <Suspense
            fallback={<div aria-hidden className="h-96 animate-pulse rounded-3xl bg-secondary" />}
        >
            <RegisterForm />
        </Suspense>
    );
}