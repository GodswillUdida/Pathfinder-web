"use client";

import {
  BookOpen,
  CreditCard,
  LifeBuoy,
  LockKeyhole,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";

const responsibilities = [
  {
    icon: UsersRound,
    title: "Applicant and learner assistance",
    description:
      "Help with registration, email verification, sign-in and basic account-access questions.",
  },
  {
    icon: BookOpen,
    title: "Learning access troubleshooting",
    description:
      "Investigate reported course, lesson, video and learning-material access problems.",
  },
  {
    icon: CreditCard,
    title: "Order and payment enquiries",
    description:
      "Review order references and payment status, then escalate unresolved payment issues.",
  },
];

const boundaries = [
  "View only the information needed to resolve a support request.",
  "Submit refund or payment-dispute requests for an authorised administrator to review.",
  "Never change grades, grant enrolments, edit payment records or change user roles.",
  "Never ask learners to share passwords or attempt to impersonate their accounts.",
];

const plannedTools = [
  "Support ticket queue and assignment",
  "Applicant and learner lookup",
  "Order and payment status lookup",
  "Learning-access issue tracking",
  "Escalation workflow and audit history",
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow="Support desk"
          title="Support overview"
          description="A focused workspace for helping applicants and learners resolve account, learning and payment issues."
        />
      </Reveal>

      <Reveal i={1}>
        <div className="flex gap-3 rounded-xl border border-border bg-muted/40 p-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <LifeBuoy className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Support workspace setup
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              The workspace shell is ready. Ticketing, people lookup and payment
              investigation tools will become available as their authorised
              backend workflows are implemented. No live records or activity
              counts are shown until those integrations exist.
            </p>
          </div>
        </div>
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Reveal i={2}>
          <Panel title="What support handles" className="h-full">
            <ul className="divide-y divide-border">
              {responsibilities.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex gap-3 py-4 first:pt-1 last:pb-1">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-foreground">{title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </Reveal>

        <Reveal i={3}>
          <Panel title="Permission boundaries" className="h-full">
            <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              Least-privilege access
            </div>
            <ul className="space-y-3">
              {boundaries.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <LockKeyhole className="mt-0.5 size-4 shrink-0 text-muted-foreground/70" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </Reveal>
      </div>

      <Reveal i={4}>
        <Panel title="Tools being connected">
          <p className="mb-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            These are the planned operational areas. They remain unavailable
            until the corresponding pages, API permissions and audit controls
            are in place.
          </p>
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {plannedTools.map((tool) => (
              <li key={tool} className="flex items-center gap-2.5 text-sm text-foreground">
                <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/50" aria-hidden />
                {tool}
              </li>
            ))}
          </ul>
        </Panel>
      </Reveal>
    </div>
  );
}
