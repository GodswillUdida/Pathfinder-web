"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { billingApi } from "@/features/billing/api";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import { getExpectedCourseIds, hasExpectedCourseAccess } from "@/features/billing/billing-state";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/store/cart.store";

function CheckoutSuccessContent() {
  const params = useSearchParams();
  const reference = params.get("reference");
  const queryOrderId = params.get("orderId");
  const { isAuthenticated, hydrated } = useAuth();
  const clearCart = useCart((state) => state.clearCart);
  const [resolvedOrderId, setResolvedOrderId] = useState<string | null>(queryOrderId);

  useEffect(() => {
    if (queryOrderId) {
      // The URL may change while this client page remains mounted.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResolvedOrderId(queryOrderId);
      return;
    }
    if (!reference) {
      setResolvedOrderId(null);
      return;
    }
    try {
      setResolvedOrderId(window.sessionStorage.getItem("pathfinder:payment-order:" + reference));
    } catch {
      setResolvedOrderId(null);
    }
  }, [queryOrderId, reference]);

  const paymentQuery = useQuery({
    queryKey: ["billing", "payment-verification", reference],
    queryFn: async () => (await billingApi.verifyPayment(reference!)).data,
    enabled: hydrated && isAuthenticated && Boolean(reference),
    retry: false,
  });

  const orderQuery = useQuery({
    queryKey: ["billing", "order", resolvedOrderId],
    queryFn: async () => (await billingApi.getOrder(resolvedOrderId!)).data,
    enabled: hydrated && isAuthenticated && Boolean(resolvedOrderId),
    retry: false,
  });

  const order = orderQuery.data;
  const paymentConfirmed = paymentQuery.data?.status === "success" && paymentQuery.data.success;
  const orderPaid = order?.status === "PAID";
  const paid = paymentConfirmed || orderPaid;
  const expectedCourseIds = useMemo(
    () => order ? getExpectedCourseIds(order.items) : [],
    [order],
  );
  const containsCohortSeat = Boolean(order?.items.some((item) => item.cohortOfferId));
  const cohortOnlyOrder = containsCohortSeat && expectedCourseIds.length === 0;

  const enrollmentQuery = useQuery({
    queryKey: ["learner", "checkout-entitlement", resolvedOrderId],
    queryFn: async () => (await enrollmentApi.listMine({ limit: 50, offset: 0 })).data,
    enabled: hydrated && isAuthenticated && Boolean(orderPaid && expectedCourseIds.length > 0),
    staleTime: 0,
    retry: false,
  });

  const entitlementVerified = Boolean(
    expectedCourseIds.length > 0 &&
    enrollmentQuery.data &&
    hasExpectedCourseAccess(expectedCourseIds, enrollmentQuery.data),
  );

  useEffect(() => {
    if (entitlementVerified) clearCart();
  }, [entitlementVerified, clearCart]);

  if (!hydrated || (reference && !paymentQuery.isFetched) || (resolvedOrderId && orderQuery.isPending)) {
    return <div className="mx-auto max-w-xl animate-pulse py-20 text-center"><div className="mx-auto size-12 rounded-full bg-secondary" /><div className="mx-auto mt-5 h-7 w-56 rounded bg-secondary" /><div className="mx-auto mt-3 h-4 w-72 rounded bg-secondary" /></div>;
  }

  if (!isAuthenticated) {
    const nextPath = "/checkout/success" + (params.toString() ? "?" + params.toString() : "");
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">Sign in to confirm your order</h1><Link href={"/login?next=" + encodeURIComponent(nextPath)} className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Sign in</Link></div>;
  }

  if (!reference && !resolvedOrderId) {
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">No order to confirm</h1><p className="mt-3 text-sm text-muted-foreground">This page needs a payment reference or order ID to verify the result.</p><Link href="/courses" className="mt-6 inline-block text-sm text-primary hover:underline">Browse courses</Link></div>;
  }

  if (paymentQuery.isError || orderQuery.isError) {
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">We couldn’t confirm this order yet.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">The verification service did not return a final result. Check again before attempting another payment.</p><Button className="mt-6" onClick={() => { void paymentQuery.refetch(); void orderQuery.refetch(); }}><RefreshCw className="size-4" /> Check again</Button></div>;
  }

  if (paid && cohortOnlyOrder) {
    return <div className="mx-auto max-w-xl py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-7" /></span><p className="pf-eyebrow mt-6">Payment confirmed</p><h1 className="mt-2 font-display text-title font-semibold">Your cohort seat payment was received.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Pathfinder is finalizing your cohort membership. Check your learner dashboard shortly. Do not submit another payment while this order is being processed.</p><Link href="/dashboard" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Go to learner dashboard</Link></div>;
  }

  if (paid && entitlementVerified) {
    return <div className="mx-auto max-w-xl py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-7" /></span><p className="pf-eyebrow mt-6">Order fulfilled</p><h1 className="mt-2 font-display text-title font-semibold">{order?.isFreeOrder ? "Your free order and course access are confirmed." : "Your payment and course access are confirmed."}</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">{order?.isFreeOrder ? "Pathfinder has completed the free order and confirmed active course entitlements for every course in it." : "Pathfinder has confirmed payment and active course entitlements for every course in this order."}</p><Link href="/my-learning" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Go to my learning</Link></div>;
  }

  if (order?.status === "REFUNDED") {
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">This order was refunded.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">The order is marked as refunded. Contact support if you need help with the refund or course access.</p><Link href="/dashboard" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Go to learner dashboard</Link></div>;
  }

  if (paid) {
    return <div className="mx-auto max-w-xl py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-warning/10 text-warning"><Clock3 className="size-7" /></span><p className="pf-eyebrow mt-6">Payment received</p><h1 className="mt-2 font-display text-title font-semibold">{order?.isFreeOrder ? "Your free order was processed. Course access is not yet verified." : "Your payment is confirmed. Course access is not yet verified."}</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">{enrollmentQuery.isError ? "We couldn't retrieve your course entitlements." : order?.isFreeOrder ? "Order processing and course entitlement are separate records. Refresh your learning list; if the course is still missing, contact Pathfinder support." : "Payment and course entitlement are separate records. Refresh your learning list; if the course is still missing, contact Pathfinder support. Do not pay again."}</p><Button className="mt-7" variant="outline" onClick={() => void enrollmentQuery.refetch()} disabled={!resolvedOrderId || enrollmentQuery.isFetching}><RefreshCw className="size-4" /> Refresh course access</Button><p className="mt-5"><Link href="/my-learning" className="text-sm text-primary hover:underline">Open my learning</Link></p></div>;
  }

  if (paymentQuery.data?.status === "failed" || order?.status === "FAILED") {
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">Payment was not completed.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">No active course entitlement has been confirmed for this order. Verify the payment status before starting another checkout.</p><Link href="/cart" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Return to cart</Link></div>;
  }

  return <div className="mx-auto max-w-xl py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-warning/10 text-warning"><Clock3 className="size-7" /></span><p className="pf-eyebrow mt-6">Payment processing</p><h1 className="mt-2 font-display text-title font-semibold">Your payment is still processing.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">We haven’t received a final confirmation yet. You can safely check again; do not submit another payment while this one is pending.</p><Button className="mt-7" onClick={() => { void paymentQuery.refetch(); void orderQuery.refetch(); }}><RefreshCw className="size-4" /> Check payment status</Button></div>;
}

export default function CheckoutSuccessPage() {
  return <section className="page-container section-y"><Suspense fallback={<div className="mx-auto max-w-xl py-20 text-center">Checking your order…</div>}><CheckoutSuccessContent /></Suspense></section>;
}
