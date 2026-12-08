// src/components/marketing/home/FinalCtaSection.tsx
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function FinalCtaSection() {
  return (
    <section data-surface="brand" className="section-y">
      <div className="page-container">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-headline text-white">
            Ready for the next level?
          </h2>
          <p className="mt-4 text-[length:var(--text-body,1.125rem)] text-white/75">
            Applications are open for the upcoming intake. Secure your place
            before seats close.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/apply"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-[15px] font-semibold text-[var(--brand-950)] transition-all duration-300 hover:bg-[var(--brand-100)] active:scale-[0.98]"
            >
              Apply now
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/cohorts"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-6 text-[15px] font-medium text-white transition-colors hover:bg-white/10"
            >
              View open cohorts
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}