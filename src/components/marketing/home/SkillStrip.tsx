"use client";

import Link from "next/link";
import {
  BookOpen,
  Calculator,
  FileSpreadsheet,
  Scale,
  TrendingUp,
  BarChart3,
  Receipt,
  Wallet,
  FileText,
  Package,
  Users,
  ShieldCheck,
  ShieldAlert,
  Laptop,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";

interface SkillItem {
  label: string;
  tag: string;
  icon: LucideIcon;
  href?: string;
}

const CREDENTIALS: SkillItem[] = [
  { label: "ICAN", tag: "Chartered", icon: Scale },
  { label: "ACCA", tag: "Global", icon: BookOpen },
  { label: "CIMA", tag: "Management", icon: TrendingUp },
  { label: "CITN", tag: "Taxation", icon: Calculator },
  { label: "IFRS", tag: "Standards", icon: FileSpreadsheet },
  { label: "Diploma", tag: "Foundation", icon: GraduationCap },
];

const PRACTICAL_SKILLS: SkillItem[] = [
  { label: "Financial Analytics", tag: "BI & Modeling", icon: BarChart3 },
  { label: "Tax & Filing", tag: "FIRS / LIRS", icon: Receipt },
  { label: "Payroll", tag: "Operations", icon: Wallet },
  { label: "Financial Reporting", tag: "Audit-Ready", icon: FileText },
  { label: "Inventory Control", tag: "Supply", icon: Package },
  { label: "HR & People Ops", tag: "Admin", icon: Users },
  { label: "Compliance", tag: "Governance", icon: ShieldCheck },
  { label: "Risk Management", tag: "Controls", icon: ShieldAlert },
  { label: "Accounting Software", tag: "ERP & Cloud", icon: Laptop },
];

function MarqueeRow({
  items,
  reverse = false,
  variant = "default",
}: {
  items: SkillItem[];
  reverse?: boolean;
  variant?: "accent" | "default";
}) {
  // Duplicate items twice for a seamless 50% translateX loop
  const trackItems = [...items, ...items];

  return (
    <div className="group relative flex overflow-hidden py-1 mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div
        className={`flex w-max shrink-0 items-center gap-3 pr-3 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:animate-none group-hover:paused ${
          reverse ? "animate-marquee-reverse" : "animate-marquee"
        }`}
      >
        {trackItems.map((skill, idx) => {
          const isDuplicate = idx >= items.length;
          const Icon = skill.icon;

          const content = (
            <>
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-md transition-colors ${
                  variant === "accent"
                    ? "bg-brand-amber/15 text-brand-amber group-hover/chip:bg-brand-amber group-hover/chip:text-white"
                    : "bg-muted text-foreground/70 group-hover/chip:bg-foreground group-hover/chip:text-background"
                }`}
              >
                <Icon className="size-3.5" strokeWidth={2.2} />
              </span>

              <span className="font-medium tracking-tight text-foreground">
                {skill.label}
              </span>

              <span className="rounded bg-muted/80 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {skill.tag}
              </span>
            </>
          );

          const chipClasses =
            "group/chip inline-flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/90 px-3.5 py-2 text-sm shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-amber/50 hover:shadow-sm";

          if (skill.href) {
            return (
              <Link
                key={`${skill.label}-${idx}`}
                href={skill.href}
                aria-hidden={isDuplicate}
                tabIndex={isDuplicate ? -1 : undefined}
                className={chipClasses}
              >
                {content}
              </Link>
            );
          }

          return (
            <div
              key={`${skill.label}-${idx}`}
              aria-hidden={isDuplicate}
              className={chipClasses}
            >
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SkillStrip() {
  return (
    <section
      aria-label="Certifications and practical finance skills"
      data-surface="paper"
      className="relative overflow-hidden border-y border-border bg-muted/20 py-7 sm:py-9"
    >
      {/* Subtle eyebrow label for context */}
      <div className="mx-auto mb-4 flex max-w-7xl items-center justify-center gap-3 px-4 text-center">
        <span className="h-px w-8 bg-border" />
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Global Charters &amp; Job-Ready Finance Skills
        </p>
        <span className="h-px w-8 bg-border" />
      </div>

      {/* Dual-track counter-scrolling marquee */}
      <div className="space-y-3">
        <MarqueeRow items={CREDENTIALS} variant="accent" />
        <MarqueeRow items={PRACTICAL_SKILLS} reverse />
      </div>
    </section>
  );
}
