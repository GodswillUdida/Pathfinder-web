"use client";

import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowRight, ReceiptText } from "lucide-react";
import { billingApi } from "@/features/billing/api";
import { Button } from "@/components/ui cpoy 1/button";
import { LearnerEmpty, LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const money = (value: string, currency: string) => new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value));
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value));
const statusClass = (status: string) => status === "PAID" ? "bg-success/10 text-success" : status === "PENDING" ? "bg-warning/15 text-warning-foreground" : "bg-muted text-muted-foreground";

export function OrdersPage() {
  const query = useInfiniteQuery({
    queryKey: ["learner", "orders"],
    queryFn: ({ pageParam }) => billingApi.listMine({ limit: 20, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.meta?.hasMore ? last.meta.offset + last.meta.limit : undefined,
    staleTime: 30_000,
  });
  if (query.isPending) return <LearnerLoading />;
  if (query.isError) return <LearnerError title="We couldn’t load your orders." onRetry={() => void query.refetch()} />;

  const orders = query.data.pages.flatMap((page) => page.data ?? []);
  const total = query.data.pages[0]?.meta?.total ?? orders.length;
  return <div className="mx-auto max-w-6xl space-y-7">
    <PageIntro eyebrow="Account" title="Orders & payments." description="A record of your course purchases, cohort seats and payment status." />
    {orders.length === 0 ? <LearnerEmpty eyebrow="Order history" title="No orders yet." description="When you purchase a course or a cohort offer, the order and payment record will appear here." action={<Link href="/dashboard/explore" className="text-sm font-semibold text-primary hover:underline">Explore courses</Link>} /> :
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Order history</h2><span className="text-xs text-muted-foreground">{total} {total === 1 ? "order" : "orders"}</span></div>
        <div className="divide-y divide-border border-y border-border">
          {orders.map((order) => {
            const labels = order.items.map((item) => item.pricing?.course.title ?? item.cohortOffer?.cohort.name ?? item.cohortOffer?.name ?? "Pathfinder purchase");
            return <Link key={order.id} href={"/orders/" + order.id} className="group flex flex-col gap-3 py-5 outline-none transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between sm:px-3 focus-visible:ring-2 focus-visible:ring-ring">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"><ReceiptText className="size-5" /></span>
                <div className="min-w-0"><p className="font-semibold">Order #{order.id.slice(0, 8).toUpperCase()}</p><p className="mt-1 truncate text-sm text-muted-foreground">{labels.join(" · ")}</p><p className="mt-1 text-xs text-muted-foreground">{dateLabel(order.createdAt)}</p></div>
              </div>
              <div className="flex items-center justify-between gap-4 pl-[3.25rem] sm:pl-0"><div className="text-right"><p className="font-semibold tabular-nums">{money(order.totalAmount, order.currency)}</p><span className={"mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold " + statusClass(order.status)}>{order.status.toLowerCase()}</span></div><ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></div>
            </Link>;
          })}
        </div>
        {query.hasNextPage ? <div className="pt-6 text-center"><Button variant="outline" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage}>{query.isFetchingNextPage ? "Loading…" : "Load more orders"}</Button></div> : null}
      </section>}
  </div>;
}
