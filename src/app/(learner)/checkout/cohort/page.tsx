"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, CheckCircle2, LockKeyhole, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { billingApi, type OrderSummary } from "@/features/billing/api";
import { cohortApi } from "@/features/cohort/api";
import { useAuth } from "@/context/AuthContext";

function money(value: string, currency: string) {
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value)); }
  catch { return currency + " " + value; }
}

function dateLabel(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value)) : "To be announced";
}

function CohortCheckoutContent() {
  const params = useSearchParams();
  const router = useRouter();
  const offerId = params.get("offerId") ?? "";
  const { user, isAuthenticated, hydrated } = useAuth();
  const [orderId, setOrderId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!offerId) return;
    try {
      // Restore the same idempotent order after a refresh.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOrderId(window.sessionStorage.getItem("pathfinder:cohort-order:" + offerId));
    } catch { setOrderId(null); }
  }, [offerId]);

  const offerQuery = useQuery({
    queryKey: ["cohort-offer", offerId],
    queryFn: async () => (await cohortApi.getOffer(offerId)).data,
    enabled: Boolean(offerId),
    retry: false,
  });
  const orderQuery = useQuery({
    queryKey: ["billing", "cohort-order", orderId],
    queryFn: async () => (await billingApi.getOrder(orderId!)).data,
    enabled: hydrated && isAuthenticated && Boolean(orderId),
    retry: false,
  });
  const offer = offerQuery.data;
  const order: OrderSummary | undefined = orderQuery.data;

  async function continueToPayment(currentOrder?: OrderSummary) {
    if (!offerId || busy || !isAuthenticated) return;
    setBusy(true);
    setError(null);
    try {
      const orderStorageKey = "pathfinder:cohort-order:" + offerId;
      const idempotencyStorageKey = "pathfinder:cohort-idempotency:" + offerId;
      let activeOrder = currentOrder;

      if (activeOrder?.status === "PAID") {
        router.push("/checkout/success?orderId=" + encodeURIComponent(activeOrder.id));
        return;
      }

      const orderExpired = Boolean(activeOrder?.expiresAt && Date.parse(activeOrder.expiresAt) <= Date.now());
      if (activeOrder && (activeOrder.status !== "PENDING" || orderExpired)) {
        if (activeOrder.status === "REFUNDED") {
          throw new Error("This cohort order was refunded. Contact Pathfinder support before trying again.");
        }
        const latestPayment = activeOrder.payments[activeOrder.payments.length - 1];
        if (latestPayment) {
          const verification = await billingApi.verifyPayment(latestPayment.reference);
          if (!verification.success || !verification.data) {
            throw new Error(verification.message || "The previous payment could not be verified. Do not pay again yet.");
          }
          if (verification.data.status === "success" && verification.data.success) {
            router.push("/checkout/success?orderId=" + encodeURIComponent(activeOrder.id));
            return;
          }
          if (verification.data.status === "pending") {
            throw new Error("The previous payment is still processing. Wait for confirmation before starting another payment.");
          }
        }
        window.sessionStorage.removeItem(orderStorageKey);
        window.sessionStorage.removeItem(idempotencyStorageKey);
        setOrderId(null);
        activeOrder = undefined;
      }

      if (!activeOrder) {
        let idempotencyKey = window.sessionStorage.getItem(idempotencyStorageKey);
        if (!idempotencyKey) {
          idempotencyKey = window.crypto.randomUUID();
          window.sessionStorage.setItem(idempotencyStorageKey, idempotencyKey);
        }
        const response = await billingApi.createOrder([{ cohortOfferId: offerId }], idempotencyKey);
        if (!response.success || !response.data) throw new Error(response.message || "The cohort order could not be created.");
        activeOrder = response.data;
        window.sessionStorage.setItem(orderStorageKey, activeOrder.id);
        setOrderId(activeOrder.id);
      }

      const payment = await billingApi.initializePaystack(activeOrder.id);
      if (!payment.success || !payment.data) throw new Error(payment.message || "Payment could not be initialized.");
      if (payment.data.requiresPayment) {
        if (!payment.data.paymentLink) throw new Error("The payment provider did not return a checkout link.");
        if (payment.data.reference) {
          window.sessionStorage.setItem("pathfinder:payment-order:" + payment.data.reference, activeOrder.id);
        }
        window.location.assign(payment.data.paymentLink);
        return;
      }
      router.push("/checkout/success?orderId=" + encodeURIComponent(payment.data.orderId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!hydrated || (Boolean(offerId) && offerQuery.isPending) || (orderId && orderQuery.isPending)) {
    return <div className="mx-auto max-w-3xl animate-pulse py-20"><div className="h-8 w-48 rounded bg-secondary" /><div className="mt-6 h-64 rounded-xl bg-secondary" /></div>;
  }

  if (!offerId || offerQuery.isError || !offer) {
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">This cohort offer is unavailable.</h1><p className="mt-3 text-sm text-muted-foreground">It may have closed or been withdrawn. Return to your application to choose another option.</p><Link href="/apply" className="mt-6 inline-flex text-sm font-semibold text-primary hover:underline">Return to application</Link></div>;
  }

  if (!isAuthenticated) {
    const next = "/checkout/cohort?offerId=" + encodeURIComponent(offerId);
    return <div className="mx-auto max-w-xl py-20 text-center"><LockKeyhole className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-5 font-display text-title font-semibold">Sign in to reserve your cohort seat.</h1><p className="mt-3 text-sm text-muted-foreground">Your application has to be verified and linked to a Pathfinder account before checkout.</p><Link href={"/login?next=" + encodeURIComponent(next)} className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground">Sign in to continue</Link></div>;
  }

  return (
    <div className="mx-auto max-w-4xl py-10 sm:py-16">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">← Back to dashboard</Link>
      <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="pf-eyebrow">Cohort seat checkout</p>
          <h1 className="mt-2 font-display text-headline font-semibold tracking-tight">Confirm your learning group.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">You’re checking out as {user?.email ?? "your Pathfinder account"}. Your seat is reserved only after successful payment confirmation.</p>
          <div className="mt-8 border-y border-border py-6">
            <div className="flex items-start justify-between gap-4">
              <div><h2 className="text-lg font-semibold">{offer.cohort.name}</h2><p className="mt-1 text-sm text-muted-foreground">{offer.name}</p></div>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">{offer.cohort.learningMode.toLowerCase()}</span>
            </div>
            <div className="mt-5 grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
              <p className="flex items-center gap-2"><MapPin className="size-4" />{offer.cohort.centre || "Online learning group"}</p>
              <p className="flex items-center gap-2"><CalendarDays className="size-4" />{dateLabel(offer.cohort.startsAt)}{offer.cohort.endsAt ? " – " + dateLabel(offer.cohort.endsAt) : ""}</p>
            </div>
            <div className="mt-6 flex items-start gap-3 border-t border-border pt-5 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /><span>{offer.includesCourseAccess ? "This offer includes course access to the courses assigned to this cohort." : "This offer covers cohort membership. Course access is handled separately."}</span></div>
          </div>
        </div>

        <aside className="h-fit border border-border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Order summary</h2>
          <div className="mt-5 flex items-center justify-between gap-3 text-sm"><span className="text-muted-foreground">{offer.name}</span><span className="font-semibold">{money(offer.price, offer.currency)}</span></div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4"><span className="font-semibold">Total</span><span className="text-lg font-semibold">{money(offer.price, offer.currency)}</span></div>
          {order ? <p className="mt-3 text-xs text-muted-foreground">Order status: {order.status.toLowerCase()}</p> : null}
          {error ? <p role="alert" className="mt-4 rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{error}</p> : null}
          <Button className="mt-6 w-full" size="lg" disabled={busy || orderQuery.isError} onClick={() => void continueToPayment(order)}>{busy ? "Preparing secure checkout…" : order ? "Continue to payment" : "Create order and pay"} <ArrowRight className="size-4" /></Button>
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />Paystack processes payment. Pathfinder confirms payment and cohort membership on the server.</p>
          {orderQuery.isError ? <p className="mt-3 text-xs text-destructive">The saved order could not be restored. Contact support before retrying.</p> : null}
        </aside>
      </div>
    </div>
  );
}

export default function CohortCheckoutPage() {
  return <section className="page-container section-y"><Suspense fallback={<div className="mx-auto max-w-3xl py-20">Loading cohort checkout…</div>}><CohortCheckoutContent /></Suspense></section>;
}
