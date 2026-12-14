"use client";

import Link from "next/link";
import { ArrowLeft, CalendarDays, MessageCircle, Megaphone } from "lucide-react";
import { useLearnerCommunities } from "@/features/learner/hooks/useLearnerCommunities";
import { LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

export function CohortCommunityPage({ cohortId }: { cohortId: string }) {
  const query = useLearnerCommunities();

  if (query.isPending) return <LearnerLoading />;
  if (query.isError || !query.data?.success) {
    return (
      <LearnerError
        title="We couldn’t load this community."
        onRetry={() => void query.refetch()}
      />
    );
  }

  const membership = (query.data.data ?? []).find(
    (item) => item.cohortId === cohortId,
  );

  if (!membership) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <h1 className="font-display text-title font-semibold">
          Community access unavailable.
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This cohort is not part of your active memberships.
        </p>
        <Link
          href="/community"
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="size-4" />
          Your communities
        </Link>
      </div>
    );
  }

  const { cohort } = membership;
  const links = [
    {
      href: `/community/${cohortId}/chat`,
      title: "Cohort chat",
      description: "Discuss lessons and ask your cohort questions.",
      icon: MessageCircle,
    },
    {
      href: `/community/${cohortId}/sessions`,
      title: "Live sessions",
      description: "See upcoming classes and join when they are open.",
      icon: CalendarDays,
    },
    {
      href: `/community/${cohortId}/resources`,
      title: "Announcements",
      description: "Read updates shared with this cohort.",
      icon: Megaphone,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <Link
        href="/community"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All communities
      </Link>

      <PageIntro
        eyebrow="Cohort workspace"
        title={cohort.name}
        description={
          cohort.centre
            ? `${cohort.centre} · ${cohort.status.toLowerCase()}`
            : `Online cohort · ${cohort.status.toLowerCase()}`
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-ring/50"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-secondary text-muted-foreground">
              <Icon className="size-4" />
            </span>
            <h2 className="mt-3 text-base font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-5 text-muted-foreground">
              {description}
            </p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              Open <span aria-hidden>→</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
