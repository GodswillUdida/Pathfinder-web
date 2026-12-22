"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, Clock3, LockKeyhole, PlayCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import { learnerApi } from "@/features/learner/api";
import type { EnrollmentDetailResponse } from "@/types/api";

function duration(seconds: number) {
  if (!seconds) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h ? h + "h " + m + "m" : m + "m";
}

export function CoursePlayer({ courseSlug, topicId }: { courseSlug: string; topicId?: string }) {
  const client = useQueryClient();
  const enrollmentsQuery = useQuery({
    queryKey: ["learner", "player-enrollments"],
    queryFn: () => enrollmentApi.listMine({ limit: 100, offset: 0 }),
    staleTime: 20_000,
  });
  const enrollment = enrollmentsQuery.data?.data?.find((item) => item.course.slug === courseSlug);
  const detailQuery = useQuery({
    queryKey: ["learner", "enrollment-detail", enrollment?.id],
    queryFn: () => enrollmentApi.getOne(enrollment!.id),
    enabled: Boolean(enrollment?.id),
    staleTime: 15_000,
  });
  const detail = detailQuery.data?.data as EnrollmentDetailResponse | undefined;
  const topics = useMemo(() => detail?.course.modules.flatMap((module) => module.topics.map((topic) => ({ ...topic, moduleId: module.id, moduleTitle: module.title }))) ?? [], [detail]);
  const selected = topics.find((topic) => topic.id === topicId) ?? topics[0];
  const selectedIndex = selected ? topics.findIndex((topic) => topic.id === selected.id) : -1;
  const moduleTopicsQuery = useQuery({
    queryKey: ["learner", "module-topics", selected?.moduleId],
    queryFn: () => learnerApi.moduleTopics(selected!.moduleId),
    enabled: Boolean(selected?.moduleId),
    staleTime: 15_000,
    refetchInterval: (query) =>
      query.state.data?.data?.some((topic) =>
        topic.id === selected?.id &&
        topic.contentType === "VIDEO" &&
        topic.videoAsset?.status !== "READY" &&
        ["QUEUED", "PROCESSING", "UPLOADED"].includes(topic.videoAsset?.status ?? "QUEUED"),
      ) ? 5_000 : false,
  });
  const selectedTopicContent = moduleTopicsQuery.data?.data?.find((topic) => topic.id === selected?.id);
  const selectedResources = selectedTopicContent?.resources ?? [];
  const contentType = selectedTopicContent?.contentType ?? "VIDEO";
  const playbackQuery = useQuery({
    queryKey: ["learner", "topic-playback", selected?.id],
    queryFn: () => learnerApi.topicPlayback(selected!.id),
    enabled: Boolean(selected?.id && contentType === "VIDEO" && selectedTopicContent?.videoAsset?.status === "READY"),
    staleTime: 8 * 60_000,
    refetchOnWindowFocus: true,
  });
  const completed = new Set(detail?.progressRecords.filter((record) => record.completed).map((record) => record.topicId) ?? []);
  const complete = useMutation({
    mutationFn: () => learnerApi.markTopicComplete(enrollment!.id, selected!.id, true),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["learner", "enrollment-detail", enrollment?.id] });
      void client.invalidateQueries({ queryKey: ["learner", "player-enrollments"] });
      void client.invalidateQueries({ queryKey: ["learner", "enrollments"] });
    },
  });

  if (enrollmentsQuery.isPending || (enrollment && detailQuery.isPending)) {
    return <div className="min-h-dvh animate-pulse bg-background p-5 sm:p-8"><div className="h-8 w-52 rounded bg-secondary" /><div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="aspect-video rounded-2xl bg-secondary" /><div className="h-[30rem] rounded-2xl bg-secondary" /></div></div>;
  }
  if (enrollmentsQuery.isError || (enrollment && detailQuery.isError)) {
    return <div className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="font-display text-title font-semibold">We couldn’t open this course.</h1><p className="mt-3 text-sm text-muted-foreground">Check your connection and try again.</p><Button className="mt-6" onClick={() => { void enrollmentsQuery.refetch(); void detailQuery.refetch(); }}><RefreshCw className="size-4" /> Retry</Button></div>;
  }
  if (!enrollment || !detail) {
    return <div className="mx-auto max-w-xl px-5 py-24 text-center"><LockKeyhole className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-4 font-display text-title font-semibold">Course access not found.</h1><p className="mt-3 text-sm text-muted-foreground">This course is not currently linked to your account.</p><Link href="/dashboard/explore" className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Explore courses</Link></div>;
  }
  if (!enrollment.hasAccess) {
    return <div className="mx-auto max-w-xl px-5 py-24 text-center"><LockKeyhole className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-4 font-display text-title font-semibold">Your course access is unavailable.</h1><p className="mt-3 text-sm text-muted-foreground">Your access may have expired, been suspended or been revoked. Contact Pathfinder support if you think this is incorrect.</p><Link href="/my-learning" className="mt-6 inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold">Back to my learning</Link></div>;
  }

  const progress = detail.progressPercentage ?? 0;
  const next = topics[selectedIndex + 1];
  const previous = topics[selectedIndex - 1];
  return <div className="min-h-dvh bg-background text-foreground">
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3"><Link href="/my-learning" aria-label="Back to my learning" className="grid size-9 shrink-0 place-items-center rounded-lg border border-border hover:bg-muted"><ArrowLeft className="size-4" /></Link><div className="min-w-0"><p className="truncate text-sm font-semibold">{detail.course.title}</p><p className="text-xs text-muted-foreground">Course player · {Math.round(progress)}% complete</p></div></div>
      <Link href="/dashboard" className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:block">Dashboard</Link>
    </header>
    <div className="mx-auto grid max-w-[1600px] gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <main className="min-w-0">
        {selected ? <>
          {contentType === "VIDEO" ? <div className="overflow-hidden rounded-xl border border-border bg-black">
            <div className="aspect-video">
              {selectedTopicContent?.videoAsset?.status === "READY" && playbackQuery.data?.data?.playbackUrl ? <iframe key={selected.id} src={playbackQuery.data.data.playbackUrl} title={selected.title} className="size-full" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> :
                selectedTopicContent?.videoAsset?.status === "READY" && playbackQuery.isPending ? <div className="grid size-full place-items-center text-sm text-white/70">Preparing secure playback…</div> :
                selectedTopicContent?.videoAsset?.status === "READY" && playbackQuery.isError ? <div className="grid size-full place-items-center px-6 text-center text-sm text-white/70">Video playback could not be prepared. Refresh this lesson to request a new secure link.</div> :
                <div className="grid size-full place-items-center px-6 text-center text-white/70"><PlayCircle className="mb-3 size-10" /><span>This lesson’s video is not ready yet.</span></div>}
            </div>
          </div> : contentType === "ARTICLE" ? <article className="rounded-xl border border-border bg-card p-5 sm:p-8"><div className="mx-auto max-w-3xl whitespace-pre-wrap text-sm leading-7 text-foreground">{selectedTopicContent?.contentBody}</div></article> :
          contentType === "URL" ? <section className="rounded-xl border border-border bg-card p-6"><p className="text-sm text-muted-foreground">External learning resource</p>{selectedTopicContent?.contentUrl ? <a href={selectedTopicContent.contentUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">Open learning resource</a> : <p className="mt-2 text-sm text-muted-foreground">The resource URL is unavailable.</p>}</section> :
          contentType === "PDF" ? <section className="overflow-hidden rounded-xl border border-border bg-card">{selectedResources.some((resource) => resource.type === "PDF" && resource.status === "READY" && resource.url) ? <iframe title={selected.title + " PDF"} src={selectedResources.find((resource) => resource.type === "PDF" && resource.status === "READY" && resource.url)?.url ?? undefined} className="h-[75vh] w-full" /> : <p className="p-6 text-sm text-muted-foreground">The PDF is still processing or is not available.</p>}</section> :
          <section className="rounded-xl border border-border bg-card p-6"><h2 className="font-display text-lg font-semibold">Learning file</h2><p className="mt-2 text-sm text-muted-foreground">Download the attached learning material below.</p></section>}
          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0"><p className="pf-eyebrow">{selected.moduleTitle}</p><h1 className="mt-2 font-display text-title font-semibold tracking-tight">{selected.title}</h1><p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 className="size-3.5" /> {duration(selected.durationSeconds)}</p></div>
            <Button onClick={() => complete.mutate()} disabled={completed.has(selected.id) || complete.isPending} variant={completed.has(selected.id) ? "outline" : "default"}>{completed.has(selected.id) ? <><CheckCircle2 className="size-4" /> Completed</> : complete.isPending ? "Saving…" : "Mark complete"}</Button>
          </div>
          {complete.isError ? <p role="alert" className="mt-3 text-sm text-destructive">{complete.error.message || "Could not save lesson progress."}</p> : null}
          {selectedResources.length > 0 ? <section className="mt-8 border-t border-border pt-6"><h2 className="font-display text-lg font-semibold">Lesson materials</h2><ul className="mt-3 divide-y divide-border border-y border-border">{selectedResources.map((resource) => <li key={resource.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-medium">{resource.title}</p><p className="mt-1 text-xs text-muted-foreground">{resource.type} · {resource.status.toLowerCase()}</p></div>{resource.type === "LINK" && resource.url && resource.status === "READY" ? <a href={resource.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary hover:underline">Open resource</a> : resource.status === "READY" && resource.url ? <a href={resource.url} target="_blank" rel="noopener noreferrer" download className="text-sm font-semibold text-primary hover:underline">Open file</a> : resource.status === "READY" ? <span className="text-xs text-muted-foreground">File URL unavailable</span> : null}</li>)}</ul></section> : moduleTopicsQuery.isError ? <p className="mt-6 text-xs text-muted-foreground">Lesson materials could not be loaded.</p> : null}
          <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-border pt-5">
            {previous ? <Link href={"/learn/" + courseSlug + "/" + previous.id} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Previous lesson</Link> : <span />}
            {next ? <Link href={"/learn/" + courseSlug + "/" + next.id} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Next lesson <ArrowRight className="size-4" /></Link> : <Link href="/my-learning" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Back to my learning <ArrowRight className="size-4" /></Link>}
          </div>
        </> : <div className="rounded-2xl border border-border p-10 text-center"><BookOpen className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-4 font-display text-xl font-semibold">No lessons published yet.</h1><p className="mt-2 text-sm text-muted-foreground">The course curriculum will appear here when lessons are available.</p></div>}
      </main>
      <aside className="min-w-0">
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="border-b border-border p-4"><h2 className="font-display text-lg font-semibold">Course content</h2><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: Math.min(100, progress) + "%" }} /></div><p className="mt-2 text-xs text-muted-foreground">{completed.size} of {topics.length} lessons completed</p></div>
          <div className="max-h-[65vh] overflow-y-auto p-3">
            {detail.course.modules.map((module, moduleIndex) => <section key={module.id} className="mb-4 last:mb-0"><h3 className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{moduleIndex + 1}. {module.title}</h3><ol className="space-y-1">{module.topics.map((topic) => { const done = completed.has(topic.id); const active = selected?.id === topic.id; return <li key={topic.id}><Link href={"/learn/" + courseSlug + "/" + topic.id} aria-current={active ? "page" : undefined} className={active ? "flex items-start gap-2.5 rounded-lg bg-primary/10 px-2.5 py-3 text-primary" : "flex items-start gap-2.5 rounded-lg px-2.5 py-3 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"}><span className="mt-0.5 shrink-0">{done ? <CheckCircle2 className="size-4 text-success" /> : active ? <PlayCircle className="size-4" /> : <Circle className="size-4" />}</span><span className="min-w-0 flex-1"><span className="block text-sm font-medium leading-5">{topic.title}</span><span className="mt-1 block text-[11px] opacity-70">{duration(topic.durationSeconds)}</span></span></Link></li>; })}</ol></section>)}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-border p-4"><Image src={detail.course.thumbnail || "/AP-Logo-5-1.svg"} alt="" width={44} height={44} className="size-11 rounded-lg object-cover" /><div className="min-w-0"><p className="text-xs font-semibold">Learning at your pace</p><p className="mt-1 text-xs text-muted-foreground">Your progress is saved to your Pathfinder account.</p></div></div>
      </aside>
    </div>
  </div>;
}
