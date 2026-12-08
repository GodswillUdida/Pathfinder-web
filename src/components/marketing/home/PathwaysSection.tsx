import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, GraduationCap } from "lucide-react";

const learningAreas = [
  {
    number: "01",
    title: "Professional examinations",
    description: "Build a structured study plan for accounting examinations, including ICAN and ATS pathways.",
    detail: "ICAN · ATS",
    icon: GraduationCap,
  },
  {
    number: "02",
    title: "Accounting software",
    description: "Develop practical confidence with accounting tools and workflows used in day-to-day finance work.",
    detail: "SAGE",
    icon: Calculator,
  },
  {
    number: "03",
    title: "Accounting foundations",
    description: "Strengthen core financial accounting knowledge through focused courses and Pathfinder diploma learning.",
    detail: "Financial Accounting · Diploma courses",
    icon: BookOpen,
  },
];

export function PathwaysSection() {
  return (
    <section data-surface="paper" data-sheet className="section-y">
      <div className="page-container">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="pf-eyebrow mb-5"><i>01</i> Learning pathways</p>
            <h2 className="font-display text-headline font-bold tracking-tight text-foreground">
              Learn with a clear <span className="text-brand-amber">direction.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
              Explore accounting education across professional examinations, practical software skills and core financial knowledge.
            </p>
          </div>
          <Link href="/programs" className="pf-link inline-flex items-center gap-2">
            Explore programmes <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-12 grid gap-x-8 md:grid-cols-3">
          {learningAreas.map((area) => {
            const Icon = area.icon;
            return (
              <article key={area.number} className="group flex flex-col border-t border-border py-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tabular-nums text-muted-foreground">{area.number}</span>
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                    <Icon className="size-5" aria-hidden />
                  </span>
                </div>
                <h3 className="mt-7 font-display text-xl font-semibold tracking-tight text-foreground">{area.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{area.description}</p>
                <p className="mt-5 text-xs font-medium tracking-wide text-muted-foreground">{area.detail}</p>
                <Link href="/courses" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  Browse courses <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
