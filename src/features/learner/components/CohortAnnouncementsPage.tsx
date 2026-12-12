"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Megaphone, Pin } from "lucide-react";
import { learnerApi } from "@/features/learner/api";
import { LearnerEmpty, LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export function CohortAnnouncementsPage({ cohortId }: { cohortId: string }) {
  const query = useQuery({ queryKey: ["learner", "cohort-announcements", cohortId], queryFn: () => learnerApi.cohortAnnouncements(cohortId), staleTime: 30_000 });
  if (query.isPending) return <LearnerLoading />;
  if (query.isError || !query.data?.success) return <LearnerError title="We couldn’t load cohort announcements." onRetry={() => void query.refetch()} />;
  const items = query.data.data ?? [];
  return <div className="mx-auto max-w-4xl space-y-7">
    <Link href={"/community/" + cohortId} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Cohort workspace</Link>
    <PageIntro eyebrow="Cohort updates" title="Announcements." description="Important notices and updates published for your cohort." />
    {items.length === 0 ? <LearnerEmpty title="No announcements yet." description="When your instructors or Pathfinder team share an update, it will appear here." /> :
      <div className="divide-y divide-border border-y border-border">{items.map((item) => <article key={item.id} className="py-5"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><Megaphone className="size-5" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2">{item.isPinned ? <Pin className="size-3.5 text-primary" /> : null}<h2 className="font-display text-lg font-semibold">{item.title}</h2></div><p className="mt-1 text-xs text-muted-foreground">{item.publishedAt ? dateLabel(item.publishedAt) : dateLabel(item.createdAt)}</p><p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground">{item.body}</p></div></div></article>)}</div>}
  </div>;
}
