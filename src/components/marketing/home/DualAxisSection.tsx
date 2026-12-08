// src/components/marketing/home/DualAxisSection.tsx
import { BookOpen, Users } from "lucide-react";

export function DualAxisSection() {
  return (
    <section data-surface="wash" className="section-y">
      <div className="page-container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="pf-eyebrow justify-center">
            <i>02</i> The Pathfinder difference
          </p>
          <h2 className="mt-3 font-display text-headline text-foreground">
            Two axes. One clear path.
          </h2>
          <p className="mt-4 text-[length:var(--text-body,1.125rem)] text-muted-foreground">
            Course access and community membership are deliberately separate.
            Buy what you need. Join the cohort when you are ready for the live
            experience.
          </p>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <div className="pf-card">
            <div className="pf-tile">
              <BookOpen className="size-5" />
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-foreground">
              Course Access
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Self-paced curriculum, progress tracking, and lifetime or
              time-bound enrollments. Available the moment payment clears.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              {[
                "Structured modules & assessments",
                "Certificate on completion",
                "No community required",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="pf-card">
            <div className="pf-tile">
              <Users className="size-5" />
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-foreground">
              Community Access
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Active StudentProfile + cohort membership unlocks live sessions,
              announcements, chat, and peer accountability.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              {[
                "Live instructor sessions",
                "Cohort chat & announcements",
                "Time-bound batch membership",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--brand-amber)]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}