// src/app/(public)/layout.tsx
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import PublicNavbar from "@/components/layout/PublicNavbar";
import Footer from "@/components/layout/Footer";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PromoBar />
      <Suspense fallback={<div className="h-16" aria-hidden />}><PublicNavbar /></Suspense>
      {/* id="main" is required by the navbar skip link */}
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}