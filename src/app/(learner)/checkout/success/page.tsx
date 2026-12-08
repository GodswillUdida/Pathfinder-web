"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { billingApi } from "@/features/billing/api";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/store/cart.store";

function CheckoutSuccessContent() {
  const params = useSearchParams();
  const reference = params.get("reference");
  const orderId = params.get("orderId");
  const { user, isAuthenticated, hydrated } = useAuth();
  const queryClient = useQueryClient();
  const clearCart = useCart((state) => state.clearCart);
  const nextPath = "/checkout/success" + (params.toString() ? "?" + params.toString() : "");

  const query = useQuery({
    queryKey: ["billing", "checkout-confirmation", reference, orderId],
    queryFn: async () => {
      if (reference) return { kind: "payment" as const, result: (await billingApi.verifyPayment(reference)).data };
      if (orderId) return { kind: "order" as const, result: (await billingApi.getOrder(orderId)).data };
      throw new Error("Missing payment reference or order identifier.");
    },
    enabled: hydrated && isAuthenticated && Boolean(reference || orderId),
    retry: false,
  });

  const paid = query.data?.kind === "payment"
    ? query.data.result?.status === "success" && query.data.result.success
    : query.data?.kind === "order" && query.data.result?.status === "PAID";
  const failed = (query.data?.kind === "payment" && query.data.result?.status === "failed")
    || (query.data?.kind === "order" && query.data.result?.status === "FAILED");
  const refunded = query.data?.kind === "order" && query.data.result?.status === "REFUNDED";

  useEffect(() => {
    if (paid) {
      clearCart();
      void queryClient.invalidateQueries({ queryKey: ["learner", "enrollments", user?.id] });
    }
  }, [paid, clearCart, queryClient, user?.id]);

  if (!hydrated) return <div className="mx-auto max-w-xl py-20 text-center">Checking your session…</div>;
  if (!isAuthenticated) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">Sign in to confirm your order</h1><Link href={"/login?next=" + encodeURIComponent(nextPath)} className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Sign in</Link></div>;
  if (!reference && !orderId) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">No order to confirm</h1><p className="mt-3 text-sm text-muted-foreground">This page needs a payment reference or order ID to verify the result.</p><Link href="/courses" className="mt-6 inline-block text-sm text-primary hover:underline">Browse courses</Link></div>;
  if (query.isPending) return <div className="mx-auto max-w-xl animate-pulse py-20 text-center"><div className="mx-auto size-12 rounded-full bg-secondary" /><div className="mx-auto mt-5 h-7 w-56 rounded bg-secondary" /><div className="mx-auto mt-3 h-4 w-72 rounded bg-secondary" /></div>;

  if (query.isError) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">We couldn’t confirm this payment yet.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your payment status has not been confirmed. Check again before attempting another payment.</p><Button className="mt-6" onClick={() => void query.refetch()}><RefreshCw className="size-4" /> Check again</Button><p className="mt-5"><Link href="/courses" className="text-sm text-primary hover:underline">Browse courses</Link></p></div>;

  if (paid) return <div className="mx-auto max-w-xl py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-7" /></span><p className="pf-eyebrow mt-6">Payment received</p><h1 className="mt-2 font-display text-title font-semibold">Your payment is confirmed.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Pathfinder has confirmed the payment. Course access is a separate entitlement, so check your learner dashboard. If the course is not visible, contact support before attempting another payment.</p><Link href="/dashboard" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Check my learning</Link></div>;

  if (refunded) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">This order was refunded.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">The order is marked as refunded. Contact support if you need help with the refund or your course access.</p><Link href="/dashboard" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Go to learner dashboard</Link></div>;

  if (failed) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">Payment was not completed.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">No course access has been granted for this order. You can return to your cart and try again.</p><Link href="/cart" className="mt-7 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Return to cart</Link></div>;

  return <div className="mx-auto max-w-xl py-20 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-warning/10 text-warning"><Clock3 className="size-7" /></span><p className="pf-eyebrow mt-6">Payment processing</p><h1 className="mt-2 font-display text-title font-semibold">Your payment is still processing.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">We haven’t received a final confirmation yet. You can safely check again; do not submit another payment while this one is pending.</p><Button className="mt-7" onClick={() => void query.refetch()}><RefreshCw className="size-4" /> Check payment status</Button></div>;
}

export default function CheckoutSuccessPage() {
  return <section className="page-container section-y"><Suspense fallback={<div className="mx-auto max-w-xl py-20 text-center">Checking your order…</div>}><CheckoutSuccessContent /></Suspense></section>;
}
