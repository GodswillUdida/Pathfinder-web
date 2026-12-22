"use client";

import Link from "next/link";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, ChevronRight } from "lucide-react";
import { learnerApi } from "@/features/learner/api";
import { Button } from "@/components/ui cpoy 1/button";
import { LearnerEmpty, LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
function notificationHref(refType: string | null, refId: string | null, data: Record<string, unknown> | null) {
  if (typeof data?.href === "string" && data.href.startsWith("/")) return data.href;
  if (refType === "ORDER" && refId) return "/orders/" + refId;
  if (refType === "COHORT" && refId) return "/community/" + refId;
  return null;
}

export function NotificationsPage() {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: ["learner", "notifications"],
    queryFn: ({ pageParam }) => learnerApi.notifications({ page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => last.meta && last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    staleTime: 15_000,
  });
  const markRead = useMutation({
    mutationFn: (id: string) => learnerApi.markNotificationRead(id),
    onSuccess: () => client.invalidateQueries({ queryKey: ["learner", "notifications"] }),
  });
  const markAll = useMutation({
    mutationFn: () => learnerApi.markAllNotificationsRead(),
    onSuccess: () => client.invalidateQueries({ queryKey: ["learner", "notifications"] }),
  });

  if (query.isPending) return <LearnerLoading />;
  if (query.isError) return <LearnerError title="We couldn’t load your notifications." onRetry={() => void query.refetch()} />;
  const notifications = query.data.pages.flatMap((page) => page.data ?? []);
  const unread = query.data.pages[0]?.meta?.unreadCount ?? 0;
  return <div className="mx-auto max-w-5xl space-y-7">
    <PageIntro eyebrow="Updates" title="Notifications." description="Important updates about your learning, payments and Pathfinder community." action={unread > 0 ? <Button variant="outline" onClick={() => markAll.mutate()} disabled={markAll.isPending}><CheckCheck className="size-4" /> Mark all read</Button> : undefined} />
    {notifications.length === 0 ? <LearnerEmpty eyebrow="Inbox" title="You’re all caught up." description="When Pathfinder has an update for you, it will appear here." /> :
      <div className="divide-y divide-border border-y border-border">
        {notifications.map((item) => {
          const href = notificationHref(item.refType, item.refId, item.data);
          const content = <div className="flex items-start gap-3"><span className={item.readAt ? "grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground" : "grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"}><Bell className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{item.title}</h2>{!item.readAt ? <span className="size-1.5 rounded-full bg-primary" aria-label="Unread" /> : null}</div>{item.body ? <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">{item.body}</p> : null}<p className="mt-2 text-xs text-muted-foreground">{dateLabel(item.createdAt)}</p></div>{href ? <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" /> : null}</div>;
          return <article key={item.id} className="py-4">
            {href ? <Link href={href} onClick={() => { if (!item.readAt) markRead.mutate(item.id); }} className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">{content}</Link> : <div>{content}<div className="mt-2 pl-[3.25rem]">{!item.readAt ? <button type="button" onClick={() => markRead.mutate(item.id)} className="text-xs font-semibold text-primary hover:underline">Mark as read</button> : null}</div></div>}
          </article>;
        })}
        {query.hasNextPage ? <div className="py-5 text-center"><Button variant="outline" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage}>Load older notifications</Button></div> : null}
      </div>}
  </div>;
}
