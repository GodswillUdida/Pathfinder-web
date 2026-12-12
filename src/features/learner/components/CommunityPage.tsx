"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, MessageCircle, UsersRound } from "lucide-react";
import { learnerApi } from "@/features/learner/api";
import { LearnerEmpty, LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const dateLabel = (value: string | null) => value ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value)) : "To be announced";

export function CommunityPage() {
  const query = useQuery({ queryKey: ["learner", "communities"], queryFn: () => learnerApi.communities(), staleTime: 30_000 });
  if (query.isPending) return <LearnerLoading />;
  if (query.isError || !query.data?.success) return <LearnerError title="We couldn’t load your communities." onRetry={() => void query.refetch()} />;
  const communities = query.data.data ?? [];
  return <div className="mx-auto max-w-6xl space-y-7">
    <PageIntro eyebrow="Student community" title="Your learning community." description="Connect with your cohort, follow announcements and join scheduled live sessions. Community access is available to active cohort members." />
    {communities.length === 0 ? <LearnerEmpty eyebrow="Cohort access" title="Your community starts with a cohort." description="You can study online without selecting a cohort. Cohort membership is optional and unlocks its own community, live sessions and class discussions." action={<Link href="/apply" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Explore application options <ArrowRight className="size-4" /></Link>} /> :
      <div className="grid gap-4 md:grid-cols-2">
        {communities.map((item) => <Link key={item.cohortId} href={"/community/" + item.cohortId} className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-ring/50 sm:p-6">
          <div className="flex items-start justify-between gap-4"><span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><UsersRound className="size-5" /></span><span className="rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success">{item.membershipStatus.toLowerCase()}</span></div>
          <h2 className="mt-5 font-display text-xl font-semibold tracking-tight">{item.cohort.name}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{item.cohort.centre || "Online cohort"} · Starts {dateLabel(item.cohort.startsAt)}</p>
          <div className="mt-6 flex flex-wrap gap-4 border-t border-border pt-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><MessageCircle className="size-3.5" /> Discussions</span><span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" /> Live sessions</span></div>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">Open community <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
        </Link>)}
      </div>}
  </div>;
}
