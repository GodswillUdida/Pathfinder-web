import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  GraduationCap,
  Users,
} from "lucide-react";

const features = [
  {
    number: "01",
    icon: BookOpen,
    title: "Learn at your own pace",
    description: "Explore structured courses organised into modules and lessons, then return to your learning workspace whenever you're ready.",
    href: "/courses",
    action: "Browse courses",
  },
  {
    number: "02",
    icon: ChartNoAxesCombined,
    title: "Keep track of your progress",
    description: "Your learning activity is connected to your course access, helping you see what you've completed and where to continue.",
    href: "/login",
    action: "Open learner workspace",
  },
  {
    number: "03",
    icon: GraduationCap,
    title: "Follow a structured pathway",
    description: "Discover programmes and the courses connected to them, so you can choose learning that matches your next professional step.",
    href: "/programs",
    action: "Explore programmes",
  },
  {
    number: "04",
    icon: Users,
    title: "Learn with a cohort",
    description: "Registered students with active cohort membership can take part in cohort spaces, announcements, live sessions and peer discussion.",
    href: "/apply",
    action: "Learn about registration",
  },
];

export default function Features() {
  return (
    <section data-surface="paper" className="section-y">
      <div className="page-container">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="max-w-md">
            <p className="pf-eyebrow mb-5"><i>02</i> The Pathfinder experience</p>
            <h2 className="font-display text-headline font-bold tracking-tight text-foreground">
              More than a place to watch lessons.
            </h2>
            <p className="mt-5 text-sm leading-7 text-muted-foreground">
              Pathfinder brings course discovery, independent learning and registered-student cohort experiences into one connected platform.
            </p>
            <Link href="/about" className="pf-link mt-7 inline-flex items-center gap-2">
              About Pathfinder <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="grid gap-x-8 sm:grid-cols-2">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.number} className="border-t border-border py-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tabular-nums text-muted-foreground">{feature.number}</span>
                    <Icon className="size-5 text-brand-600" aria-hidden />
                  </div>
                  <h3 className="mt-6 font-display text-lg font-semibold tracking-tight text-foreground">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{feature.description}</p>
                  <Link href={feature.href} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                    {feature.action} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
