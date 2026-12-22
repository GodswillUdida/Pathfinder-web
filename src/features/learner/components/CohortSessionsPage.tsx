"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, CalendarClock, ExternalLink } from "lucide-react";
import { learnerApi } from "@/features/learner/api";
import { Button } from "@/components/ui cpoy 1/button";
import { LearnerEmpty, LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeStyle: "short" }).format(new Date(value));

export function CohortSessionsPage({ cohortId }: { cohortId: string }) {
  const [joinMessage, setJoinMessage] = useState("");
  const query = useQuery({ queryKey: ["learner", "cohort-sessions", cohortId], queryFn: () => learnerApi.liveSessions(cohortId), staleTime: 15_000 });
  const join = useMutation({
    mutationFn: (id: string) => learnerApi.joinLiveSession(id),
    onSuccess: (result) => {
      const target = result.data?.joinUrl || result.data?.fallbackJoinUrl;
      if (result.success && target) window.location.assign(target);
      else if (result.success) setJoinMessage("This session uses an in-app room that is not yet available in the learner workspace. Contact your instructor for the joining instructions.");
    },
  });
  if (query.isPending) return <LearnerLoading />;
  if (query.isError || !query.data?.success) return <LearnerError title="We couldn’t load live sessions." onRetry={() => void query.refetch()} />;
  const sessions = query.data.data ?? [];
  return <div className="mx-auto max-w-4xl space-y-7">
    <Link href={"/community/" + cohortId} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Cohort workspace</Link>
    <PageIntro eyebrow="Class timetable" title="Live sessions." description="Upcoming online classes and cohort sessions. Join links are requested securely when you choose to join." />
    {join.isError ? <p role="alert" className="text-sm text-destructive">{join.error.message || "Unable to join this session."}</p> : null}
    {joinMessage ? <p role="status" className="text-sm text-muted-foreground">{joinMessage}</p> : null}
    {sessions.length === 0 ? <LearnerEmpty title="No upcoming sessions." description="Your instructors have not scheduled another live session for this cohort yet." /> :
      <div className="divide-y divide-border border-y border-border">{sessions.map((session) => <article key={session.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><CalendarClock className="size-5" /></span><div><h2 className="font-semibold">{session.title}</h2><p className="mt-1 text-sm text-muted-foreground">{dateLabel(session.startsAt)}</p>{session.description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{session.description}</p> : null}<p className="mt-2 text-xs text-muted-foreground">{session.provider.replace(/_/g, " ")} · {session.status.toLowerCase()}</p></div></div><Button onClick={() => { setJoinMessage(""); join.mutate(session.id); }} disabled={join.isPending || session.status === "CANCELLED" || session.provider === "LIVEKIT"}>{session.provider === "LIVEKIT" ? "In-app room pending" : join.isPending ? "Preparing…" : "Join session"} <ExternalLink className="size-4" /></Button></article>)}</div>}
  </div>;
}
