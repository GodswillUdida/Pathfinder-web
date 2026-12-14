// src/app/(public)/layout.tsx
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import PublicNavbar from "@/components/layout/PublicNavbar";
import Footer from "@/components/layout/Footer";

function PromoBar() {
  return (
    <div className="relative z-50 bg-[var(--brand-navy)] text-white">
      <div className="page-container flex h-10 items-center justify-center gap-x-3 text-[13px] font-medium tracking-wide">
        <span className="hidden text-white/70 sm:inline">
          Build your next accounting skill
        </span>
        <Link
          href="/programs"
          className="group inline-flex items-center gap-1.5 text-white transition-colors hover:text-[var(--brand-amber)] focus-visible:outline-offset-2"
        >
          Explore programmes
          <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}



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