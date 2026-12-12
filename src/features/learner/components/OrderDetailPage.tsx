"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Clock3, CreditCard, ExternalLink, ReceiptText } from "lucide-react";
import { billingApi } from "@/features/billing/api";
import { LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const money = (value: string, currency: string) => new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value));
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const query = useQuery({ queryKey: ["learner", "order", orderId], queryFn: () => billingApi.getOrder(orderId), staleTime: 30_000 });
  if (query.isPending) return <LearnerLoading rows={2} />;
  if (query.isError || !query.data?.success || !query.data.data) return <LearnerError title="We couldn’t load this order." onRetry={() => void query.refetch()} />;
  const order = query.data.data;
  const paid = order.status === "PAID";
  return <div className="mx-auto max-w-4xl space-y-7">
    <Link href="/orders" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All orders</Link>
    <PageIntro eyebrow="Order details" title={"Order #" + order.id.slice(0, 8).toUpperCase()} description={"Placed " + dateLabel(order.createdAt)} />
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-secondary"><ReceiptText className="size-5" /></span><div><p className="text-sm font-semibold">Payment status</p><p className="mt-0.5 text-xs text-muted-foreground">{paid ? "Payment confirmed" : order.status === "PENDING" ? "Awaiting payment confirmation" : "Payment is not complete"}</p></div></div><span className={paid ? "rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success" : "rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground"}>{order.status}</span></div>
      <div className="mt-7 divide-y divide-border border-y border-border">
        {order.items.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-3 py-4"><div><p className="font-medium">{item.pricing?.course.title ?? item.cohortOffer?.cohort.name ?? item.cohortOffer?.name ?? "Pathfinder purchase"}</p><p className="mt-1 text-xs text-muted-foreground">{item.pricing?.name ?? item.cohortOffer?.name ?? "Access"} · Qty {item.quantity}</p></div><p className="font-semibold tabular-nums">{money(item.unitPrice, order.currency)}</p></div>)}
      </div>
      <div className="ml-auto mt-5 max-w-xs space-y-2"><div className="flex justify-between text-sm text-muted-foreground"><span>Order total</span><span className="font-semibold text-foreground">{money(order.totalAmount, order.currency)}</span></div></div>
    </section>
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-7"><h2 className="font-display text-lg font-semibold">Payment attempts</h2>{order.payments.length ? <div className="mt-4 divide-y divide-border">{order.payments.map((payment) => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium">{payment.gateway} · {payment.reference}</p><p className="mt-1 text-xs text-muted-foreground">{dateLabel(payment.createdAt)}</p></div><span className="text-xs font-semibold">{payment.status}</span></div>)}</div> : <p className="mt-3 text-sm text-muted-foreground">No payment attempt has been recorded for this order.</p>}</section>
    {!paid && order.status === "PENDING" ? <p className="flex items-start gap-2 text-sm text-muted-foreground"><Clock3 className="mt-0.5 size-4 shrink-0" /> If you have just paid, allow the payment provider to confirm the transaction. Avoid creating a duplicate order while the payment is processing.</p> : null}
    {paid ? <p className="flex items-start gap-2 text-sm text-success"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /> Payment is confirmed. Course or cohort access is managed separately by Pathfinder fulfilment.</p> : null}
  </div>;
}
