// src/app/(public)/about/page.tsx
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Laptop,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";

const PATHWAYS = [
  {
    title: "Professional accounting",
    description:
      "Structured preparation pathways for ICAN and the ATS examinations.",
    detail: "ICAN · ATS-1 · ATS-2",
    icon: GraduationCap,
  },
  {
    title: "Practical accounting software",
    description:
      "Focused learning in accounting tools and the workflows used to manage financial records.",
    detail: "SAGE",
    icon: Laptop,
  },
  {
    title: "Accounting foundations",
    description:
      "Build a stronger understanding of financial accounting through focused courses.",
    detail: "Financial Accounting",
    icon: BookOpen,
  },
  {
    title: "Diploma and certificate learning",
    description:
      "Explore diploma courses and certificate pathways designed around focused areas of study.",
    detail: "Diploma courses · Certificates",
    icon: Compass,
  },
];

const VALUES = [
  {
    title: "Integrity",
    description:
      "Acting with honesty, accountability and respect in learning and professional practice.",
    icon: ShieldCheck,
  },
  {
    title: "Practical excellence",
    description:
      "Connecting accounting concepts with the skills learners need to apply them.",
    icon: Target,
  },
  {
    title: "Learner support",
    description:
      "Creating a structured learning environment where learners can make steady progress.",
    icon: Users,
  },
];

const OBJECTIVES = [
  "Make accounting concepts easier to understand and apply.",
  "Support learners preparing for ICAN and ATS examinations.",
  "Provide focused courses in accounting software and financial accounting.",
  "Offer online learning and structured physical-class pathways.",
];

export default function AboutPage() {
  return (
    <div className="min-h-dvh">
      <section data-surface="ink" className="section-y">
        <div className="page-container">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="max-w-2xl">
              <p className="pf-eyebrow">
                <i>About</i>
                Accountant Pathfinder
              </p>
              <h1 className="mt-5 font-display text-display text-foreground text-balance">
                Accounting education built around{" "}
                <span className="text-[var(--brand-amber)]">
                  practical understanding.
                </span>
              </h1>
              <p className="mt-6 max-w-prose text-base leading-relaxed text-muted-foreground sm:text-lg">
                Accountant Pathfinder provides structured accounting
                programmes and focused courses for learners who want to prepare
                for professional examinations, strengthen their fundamentals
                and develop practical skills.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/programs" className="pf-cta">
                  Explore programmes
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/contact" className="pf-cta-secondary">
                  Talk to our team
                </Link>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-lg border border-border bg-card p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-border pb-5">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  How we teach
                </span>
                <Compass className="size-5 text-primary" aria-hidden />
              </div>
              <div className="mt-7 space-y-6">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Learn with structure
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Follow a clear programme or course pathway with a defined
                    learning focus.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Build practical understanding
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Work through accounting concepts and applied learning
                    relevant to the subject.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Choose a learning format
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Access online learning or explore the physical-class
                    application pathway.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section data-surface="paper" data-sheet className="section-y">
        <div className="page-container">
          <div className="max-w-2xl">
            <p className="pf-eyebrow">
              <i>01</i>
              What we offer
            </p>
            <h2 className="mt-3 font-display text-headline text-foreground text-balance">
              Learning pathways for different goals
            </h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
              From professional examination preparation to focused practical
              courses, each pathway has a clear learning purpose.
            </p>
          </div>

          <div className="mt-9 divide-y divide-border border-y border-border">
            {PATHWAYS.map((pathway, index) => (
              <article
                key={pathway.title}
                className="grid gap-4 py-6 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:gap-6"
              >
                <span className="grid size-11 place-items-center rounded-md border border-border bg-card text-primary">
                  <pathway.icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-foreground">
                    {pathway.title}
                  </h3>
                  <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
                    {pathway.description}
                  </p>
                  <p className="mt-2 text-xs font-medium text-muted-foreground">
                    {pathway.detail}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section data-surface="wash" className="section-y">
        <div className="page-container">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="pf-eyebrow">
                <i>02</i>
                Our direction
              </p>
              <h2 className="mt-3 font-display text-headline text-foreground text-balance">
                A clear purpose for every learning journey
              </h2>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
                Our focus is to make accounting education structured,
                understandable and useful beyond the classroom.
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Our mission
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  To equip learners with accounting, business and technology
                  skills through structured education, practical training and
                  supportive teaching.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Our vision
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  To be a trusted centre for applied accounting education and
                  professional development.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-border pt-8">
            <h3 className="text-base font-semibold text-foreground">
              What we work towards
            </h3>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {OBJECTIVES.map((objective) => (
                <li key={objective} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="text-sm leading-relaxed text-muted-foreground">
                    {objective}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section data-surface="paper" className="section-y">
        <div className="page-container">
          <div className="max-w-2xl">
            <p className="pf-eyebrow">
              <i>03</i>
              Our values
            </p>
            <h2 className="mt-3 font-display text-headline text-foreground">
              The principles behind the work
            </h2>
          </div>

          <div className="mt-8 grid gap-6 border-t border-border pt-6 sm:grid-cols-3">
            {VALUES.map((value) => (
              <article key={value.title} className="min-w-0">
                <value.icon className="size-5 text-primary" aria-hidden />
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section data-surface="ink" className="section-y">
        <div className="page-container flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="pf-eyebrow">
              <i>Next step</i>
              Start learning
            </p>
            <h2 className="mt-3 font-display text-headline text-foreground">
              Find the pathway that fits your goal.
            </h2>
          </div>
          <Link href="/programs" className="pf-cta shrink-0">
            View programmes
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
