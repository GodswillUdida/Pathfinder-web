"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, MessageCircle, Megaphone } from "lucide-react";
import { learnerApi } from "@/features/learner/api";
import { LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

export function CohortCommunityPage({ cohortId }: { cohortId: string }) {
  const query = useQuery({ queryKey: ["learner", "communities"], queryFn: () => learnerApi.communities(), staleTime: 30_000 });
  if (query.isPending) return <LearnerLoading />;
  if (query.isError || !query.data?.success) return <LearnerError title="We couldn’t load this community." onRetry={() => void query.refetch()} />;
  const membership = (query.data.data ?? []).find((item) => item.cohortId === cohortId);
  if (!membership) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">Community access unavailable.</h1><p className="mt-3 text-sm text-muted-foreground">This cohort is not part of your active memberships.</p><Link href="/community" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="size-4" /> Your communities</Link></div>;
  const cohort = membership.cohort;
  const links = [
    { href: "/community/" + cohortId + "/chat", title: "Cohort chat", description: "Discuss lessons and ask your cohort questions.", icon: MessageCircle },
    { href: "/community/" + cohortId + "/sessions", title: "Live sessions", description: "See upcoming classes and join when they are open.", icon: CalendarDays },
    { href: "/community/" + cohortId + "/resources", title: "Announcements", description: "Read updates shared with this cohort.", icon: Megaphone },
  ];
  return <div className="mx-auto max-w-5xl space-y-7">
    <Link href="/community" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All communities</Link>
    <PageIntro eyebrow="Cohort workspace" title={cohort.name + "."} description={cohort.centre ? cohort.centre + " · " + cohort.status.toLowerCase() : "Online cohort · " + cohort.status.toLowerCase()} />
    <div className="grid gap-4 md:grid-cols-3">{links.map(({ href, title, description, icon: Icon }) => <Link key={href} href={href} className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-ring/50"><span className="grid size-10 place-items-center rounded-xl bg-secondary text-muted-foreground"><Icon className="size-5" /></span><h2 className="mt-4 font-display text-lg font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">Open <span aria-hidden>→</span></span></Link>)}</div>
  </div>;
}
