"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { billingApi } from "@/features/billing/api";
import { useAuth } from "@/context/AuthContext";
import { useCart, useCartHasHydrated } from "@/store/cart.store";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isAuthenticated, hydrated: authHydrated } = useAuth();
  const cartHydrated = useCartHasHydrated();
  const items = useCart((state) => state.items);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const currencies = new Set(items.map((item) => item.currency));
  const mixedCurrencies = currencies.size > 1;
  const invalidQuantities = items.some((item) => item.quantity !== 1);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const currency = items[0]?.currency ?? "NGN";

  async function startCheckout() {
    if (!items.length || mixedCurrencies || invalidQuantities || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      idempotencyKey.current ??= window.crypto.randomUUID();
      const orderResponse = await billingApi.createOrder(items.map((item) => ({ pricingId: item.pricingId, quantity: 1 as const })), idempotencyKey.current);
      const order = orderResponse.data;
      if (!order?.id) throw new Error("The order could not be created. Please try again.");
      const paymentResponse = await billingApi.initializePaystack(order.id);
      const payment = paymentResponse.data;
      if (!payment) throw new Error("Payment initialization returned an invalid response.");
      if (payment.requiresPayment) {
        if (!payment.paymentLink) throw new Error("The payment provider did not return a checkout link.");
        window.location.assign(payment.paymentLink);
        return;
      }
      router.push("/checkout/success?orderId=" + encodeURIComponent(payment.orderId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not be started. Please try again.");
      setSubmitting(false);
    }
  }

  if (!cartHydrated || !authHydrated) return <section className="page-container section-y"><div className="mx-auto max-w-3xl animate-pulse"><div className="h-9 w-48 rounded bg-secondary" /><div className="mt-8 h-48 rounded-xl bg-secondary" /></div></section>;

  if (!isAuthenticated) {
    return <section className="page-container section-y"><div className="mx-auto max-w-xl border border-border bg-card p-8 text-center"><LockKeyhole className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-5 font-display text-title font-semibold">Sign in to continue</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your cart is saved in this browser. Sign in or create an account to place the order and access your courses.</p><Link href="/login?next=%2Fcheckout" className="mt-6 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80">Sign in to checkout <ArrowRight className="size-4" /></Link><Link href="/register?next=%2Fcheckout" className="mt-4 inline-block text-sm text-primary hover:underline">Create an account</Link></div></section>;
  }

  if (!items.length) return <section className="page-container section-y"><div className="mx-auto max-w-xl py-16 text-center"><h1 className="font-display text-title font-semibold">Nothing to checkout</h1><p className="mt-3 text-sm text-muted-foreground">Add a course to your cart first.</p><Link href="/courses" className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Browse courses</Link></div></section>;

  return (
    <section className="page-container section-y">
      <div className="mx-auto max-w-4xl">
        <Link href="/cart" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to cart</Link>
        <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div><p className="pf-eyebrow">Secure checkout</p><h1 className="mt-2 font-display text-display font-semibold tracking-tight">Review your order</h1><p className="mt-3 text-sm text-muted-foreground">Signed in as {user?.email ?? "your Pathfinder account"}.</p><div className="mt-8 divide-y divide-border border-y border-border">{items.map((item) => <div key={item.pricingId} className="flex items-center justify-between gap-4 py-4"><div className="min-w-0"><p className="font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">Course access</p></div><p className="shrink-0 text-sm font-semibold">{new Intl.NumberFormat("en-NG", { style: "currency", currency: item.currency, maximumFractionDigits: 0 }).format(item.price)}</p></div>)}</div></div>
          <aside className="h-fit border border-border bg-card p-6"><h2 className="font-display text-lg font-semibold">Payment summary</h2><div className="mt-5 flex items-center justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-semibold">{new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(total)}</span></div><div className="mt-4 flex items-center justify-between border-t border-border pt-4"><span className="font-semibold">Total</span><span className="text-lg font-semibold">{new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(total)}</span></div>
            {mixedCurrencies ? <p className="mt-5 text-xs leading-5 text-destructive">This order contains multiple currencies. Return to your cart and separate them before checkout.</p> : null}
            {invalidQuantities ? <p className="mt-3 text-xs leading-5 text-destructive">A course can only be purchased once per order. Remove the affected item from your cart and add it again.</p> : null}
            {error ? <p role="alert" className="mt-5 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
            <Button className="mt-6 w-full" disabled={submitting || mixedCurrencies || invalidQuantities} onClick={() => void startCheckout()}>{submitting ? "Preparing secure checkout…" : total <= 0 ? "Complete free order" : "Place order and pay"} <ArrowRight className="size-4" /></Button>
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />Payments are processed securely by Paystack. Pathfinder confirms course access after server-side payment verification.</p><p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Your session is protected by secure cookies.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
