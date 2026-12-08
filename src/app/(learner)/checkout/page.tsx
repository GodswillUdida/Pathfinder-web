"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { billingApi, type OrderSummary } from "@/features/billing/api";
import {
  buildCreateOrderItems,
  getCheckoutFingerprint,
  getCheckoutOrderState,
  getOrCreateCheckoutSession,
  type CheckoutSessionKey,
} from "@/features/billing/billing-state";
import { useAuth } from "@/context/AuthContext";
import { useCart, useCartHasHydrated } from "@/store/cart.store";

interface RestoredCheckoutState {
  fingerprint: string;
  session: CheckoutSessionKey | null;
  orderId: string | null;
}

function sessionStorageKey(fingerprint: string): string {
  return "pathfinder:checkout:" + fingerprint;
}

function paymentOrderStorageKey(reference: string): string {
  return "pathfinder:payment-order:" + reference;
}

function money(amount: string | number, currency: string): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

function readSession(fingerprint: string): CheckoutSessionKey | null {
  try {
    const raw = window.sessionStorage.getItem(sessionStorageKey(fingerprint));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CheckoutSessionKey>;
    if (value.fingerprint !== fingerprint || !value.idempotencyKey) return null;
    return {
      fingerprint,
      idempotencyKey: value.idempotencyKey,
      ...(value.orderId ? { orderId: value.orderId } : {}),
    };
  } catch {
    return null;
  }
}

function writeSession(session: CheckoutSessionKey): void {
  try {
    window.sessionStorage.setItem(sessionStorageKey(session.fingerprint), JSON.stringify(session));
  } catch {
    // The in-memory session still protects duplicate clicks during this mount.
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isAuthenticated, hydrated: authHydrated } = useAuth();
  const cartHydrated = useCartHasHydrated();
  const items = useCart((state) => state.items);
  const fingerprint = useMemo(
    () => getCheckoutFingerprint(items.map((item) => item.pricingId)),
    [items],
  );
  const currencies = new Set(items.map((item) => item.currency));
  const mixedCurrencies = currencies.size > 1;
  const invalidQuantities = items.some((item) => item.quantity !== 1);

  const [restoredState, setRestoredState] = useState<RestoredCheckoutState | null>(null);
  const [createdOrderState, setCreatedOrderState] = useState<{
    fingerprint: string;
    order: OrderSummary;
  } | null>(null);
  const [verifiedFailedPaymentRef, setVerifiedFailedPaymentRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<CheckoutSessionKey | null>(null);

  const sessionLoaded = restoredState?.fingerprint === fingerprint;
  const restoredOrderId = sessionLoaded ? restoredState.orderId : null;
  const createdOrder = createdOrderState?.fingerprint === fingerprint
    ? createdOrderState.order
    : null;

  useEffect(() => {
    if (!cartHydrated) return;
    const saved = fingerprint ? readSession(fingerprint) : null;
    sessionRef.current = saved;
    // Restore browser-persisted checkout state after Zustand cart hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRestoredState({
      fingerprint,
      session: saved,
      orderId: saved?.orderId ?? null,
    });
  }, [cartHydrated, fingerprint]);

  const orderQuery = useQuery({
    queryKey: ["billing", "order", restoredOrderId],
    queryFn: async () => {
      const response = await billingApi.getOrder(restoredOrderId!);
      if (!response.data) throw new Error("The saved order response was empty.");
      return response.data;
    },
    enabled: Boolean(sessionLoaded && restoredOrderId && !createdOrder),
    retry: false,
  });

  const order = createdOrder ?? orderQuery.data ?? null;

  const createOrderMutation = useMutation({
    mutationFn: async (input: { items: ReturnType<typeof buildCreateOrderItems>; idempotencyKey: string }) => {
      const response = await billingApi.createOrder(input.items, input.idempotencyKey);
      if (!response.data) throw new Error("Pathfinder returned an empty order response.");
      return response.data;
    },
  });

  const initializePaymentMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await billingApi.initializePaystack(orderId);
      if (!response.data) throw new Error("Payment initialization returned an empty response.");
      return response.data;
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: async (reference: string) => {
      const response = await billingApi.verifyPayment(reference);
      if (!response.data) throw new Error("Payment verification returned an empty response.");
      return response.data;
    },
  });

  async function createOrder(forceNew = false) {
    if (!items.length || mixedCurrencies || invalidQuantities || createOrderMutation.isPending) return;

    setError(null);
    try {
      if (forceNew) {
        try {
          window.sessionStorage.removeItem(sessionStorageKey(fingerprint));
        } catch {
          // Continue with a new in-memory checkout session.
        }
        sessionRef.current = null;
        setCreatedOrderState(null);
        setVerifiedFailedPaymentRef(null);
        setRestoredState({ fingerprint, session: null, orderId: null });
      }

      const session = getOrCreateCheckoutSession(
        sessionRef.current,
        fingerprint,
        () => window.crypto.randomUUID(),
      );
      sessionRef.current = session;
      writeSession(session);

      const createdOrder = await createOrderMutation.mutateAsync({
        items: buildCreateOrderItems(items.map((item) => item.pricingId)),
        idempotencyKey: session.idempotencyKey,
      });
      if (!createdOrder.id || createdOrder.totalAmount === undefined || !createdOrder.currency) {
        throw new Error("Pathfinder returned an incomplete order. Please contact support before paying.");
      }

      const nextSession = { ...session, orderId: createdOrder.id };
      sessionRef.current = nextSession;
      writeSession(nextSession);
      setCreatedOrderState({ fingerprint, order: createdOrder });
      setRestoredState({ fingerprint, session: nextSession, orderId: createdOrder.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The order could not be created. Please try again.");
    }
  }

  async function initializePayment(currentOrder: OrderSummary) {
    setError(null);
    try {
      const payment = await initializePaymentMutation.mutateAsync(currentOrder.id);
      if (payment.requiresPayment) {
        if (!payment.paymentLink) throw new Error("The payment provider did not return a checkout link.");
        if (payment.reference) {
          try {
            window.sessionStorage.setItem(paymentOrderStorageKey(payment.reference), currentOrder.id);
          } catch {
            // Payment can still proceed; entitlement confirmation will require a later order lookup.
          }
        }
        window.location.assign(payment.paymentLink);
        return;
      }

      router.push("/checkout/success?orderId=" + encodeURIComponent(payment.orderId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment could not be initialized. Check the order before retrying.");
    }
  }

  async function verifyClosedOrderPayment() {
    if (!order || !latestPayment?.reference || verifyPaymentMutation.isPending) return;
    setError(null);
    try {
      const verification = await verifyPaymentMutation.mutateAsync(latestPayment.reference);
      if (verification.status === "success" && verification.success) {
        router.push("/checkout/success?orderId=" + encodeURIComponent(order.id));
        return;
      }
      if (verification.status === "pending") {
        setError("The previous payment is still being checked. Wait for confirmation before creating another order.");
        return;
      }
      setVerifiedFailedPaymentRef(latestPayment.reference);
      setError("The provider reports that the previous payment failed. You can now create a new order; keep the previous reference if you need support.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't verify the previous payment.");
    }
  }

  async function continueCheckout() {
    if (!order || initializePaymentMutation.isPending || verifyPaymentMutation.isPending) return;

    if (order.status === "PAID") {
      router.push("/checkout/success?orderId=" + encodeURIComponent(order.id));
      return;
    }

    if (order.status !== "PENDING") {
      setError("This order is no longer payable. Verify any previous payment before creating another order.");
      return;
    }

    if (latestPayment?.status === "FAILED") {
      try {
        const verification = await verifyPaymentMutation.mutateAsync(latestPayment.reference);
        if (verification.status === "success" && verification.success) {
          router.push("/checkout/success?orderId=" + encodeURIComponent(order.id));
          return;
        }
        if (verification.status === "pending") {
          setError("The previous payment is still being checked. Wait for confirmation before retrying.");
          return;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "We couldn't verify the previous payment.");
        return;
      }
    }

    await initializePayment(order);
  }

  const orderState = order ? getCheckoutOrderState(order) : null;
  const latestPayment = order?.payments.reduce<OrderSummary["payments"][number] | undefined>(
    (latest, payment) => !latest || Date.parse(payment.createdAt) > Date.parse(latest.createdAt)
      ? payment
      : latest,
    undefined,
  );
  const busy = createOrderMutation.isPending ||
    initializePaymentMutation.isPending ||
    verifyPaymentMutation.isPending ||
    orderQuery.isFetching;

  if (!cartHydrated || !authHydrated || !sessionLoaded || (restoredOrderId && orderQuery.isPending)) {
    return <section className="page-container section-y"><div className="mx-auto max-w-3xl animate-pulse"><div className="h-9 w-48 rounded bg-secondary" /><div className="mt-8 h-48 rounded-xl bg-secondary" /></div></section>;
  }

  if (restoredOrderId && orderQuery.isError && !createdOrder) {
    return <section className="page-container section-y"><div className="mx-auto max-w-xl py-16 text-center"><h1 className="font-display text-title font-semibold">We couldn’t restore your order.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your previous checkout may still be active. Retry loading it before creating another order or attempting payment.</p><Button className="mt-6" onClick={() => void orderQuery.refetch()} disabled={orderQuery.isFetching}>Retry order lookup</Button><p className="mt-5"><Link href="/cart" className="text-sm text-primary hover:underline">Return to cart</Link></p></div></section>;
  }

  if (!isAuthenticated) {
    return <section className="page-container section-y"><div className="mx-auto max-w-xl border border-border bg-card p-8 text-center"><LockKeyhole className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-5 font-display text-title font-semibold">Sign in to continue</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your cart is saved in this browser. Sign in or create an account to place the order and access your courses.</p><Link href="/login?next=%2Fcheckout" className="mt-6 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80">Sign in to checkout <ArrowRight className="size-4" /></Link><Link href="/register?next=%2Fcheckout" className="mt-4 inline-block text-sm text-primary hover:underline">Create an account</Link></div></section>;
  }

  if (!items.length) {
    return <section className="page-container section-y"><div className="mx-auto max-w-xl py-16 text-center"><h1 className="font-display text-title font-semibold">Nothing to checkout</h1><p className="mt-3 text-sm text-muted-foreground">Add a course to your cart first.</p><Link href="/courses" className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Browse courses</Link></div></section>;
  }

  return (
    <section className="page-container section-y">
      <div className="mx-auto max-w-4xl">
        <Link href="/cart" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to cart</Link>
        <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <p className="pf-eyebrow">Secure checkout</p>
            <h1 className="mt-2 font-display text-display font-semibold tracking-tight">Review your order</h1>
            <p className="mt-3 text-sm text-muted-foreground">Signed in as {user?.email ?? "your Pathfinder account"}.</p>
            <div className="mt-8 divide-y divide-border border-y border-border">
              {items.map((item) => (
                <div key={item.pricingId} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0"><p className="font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">Course access</p></div>
                  <p className="shrink-0 text-sm text-muted-foreground">{order ? "Included in server order" : "Price confirmed after order creation"}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="h-fit border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">Payment summary</h2>
            {order ? (
              <>
                <div className="mt-5 flex items-center justify-between text-sm"><span className="text-muted-foreground">Order total</span><span className="font-semibold">{money(order.totalAmount, order.currency)}</span></div>
                <p className="mt-2 text-xs text-muted-foreground">Calculated by Pathfinder from the current published prices.</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4"><span className="font-semibold">Amount due</span><span className="text-lg font-semibold">{money(order.totalAmount, order.currency)}</span></div>
                <p className="mt-3 text-xs text-muted-foreground">Order status: {order.status.toLowerCase().replace("_", " ")}</p>
              </>
            ) : (
              <div className="mt-5 border-y border-border py-4"><p className="text-sm font-medium">Your final total is calculated securely when the order is created.</p><p className="mt-2 text-xs leading-5 text-muted-foreground">No payment will start until Pathfinder returns the order total and you review it here.</p></div>
            )}

            {mixedCurrencies ? <p className="mt-5 text-xs leading-5 text-destructive">This order contains multiple currencies. Return to your cart and separate them before checkout.</p> : null}
            {invalidQuantities ? <p className="mt-3 text-xs leading-5 text-destructive">A course can only be purchased once per order. Remove the affected item from your cart and add it again.</p> : null}
            {error ? <p role="alert" className="mt-5 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}

            {!order ? (
              <Button className="mt-6 w-full" disabled={busy || mixedCurrencies || invalidQuantities} onClick={() => void createOrder()}>{createOrderMutation.isPending ? "Creating order…" : "Create order and review total"} <ArrowRight className="size-4" /></Button>
            ) : orderState === "paid" ? (
              <Button className="mt-6 w-full" onClick={() => router.push("/checkout/success?orderId=" + encodeURIComponent(order.id))}>View order confirmation <ArrowRight className="size-4" /></Button>
            ) : orderState === "refunded" ? (
              <p className="mt-5 text-sm leading-6 text-muted-foreground">This order has been refunded and cannot be paid again.</p>
            ) : orderState === "expired" ? (
              <>
                <p className="mt-5 text-xs leading-5 text-muted-foreground">This order has expired. Verify any payment attempt before creating another order.</p>
                {latestPayment?.reference && verifiedFailedPaymentRef !== latestPayment.reference ? (
                  <Button className="mt-4 w-full" variant="outline" disabled={busy} onClick={() => void verifyClosedOrderPayment()}>{verifyPaymentMutation.isPending ? "Checking previous payment…" : "Verify previous payment"}</Button>
                ) : (
                  <Button className="mt-4 w-full" variant="outline" disabled={busy} onClick={() => void createOrder(true)}>Create a new order</Button>
                )}
              </>
            ) : orderState === "failed" ? (
              <>
                <p className="mt-5 text-xs leading-5 text-muted-foreground">This order is closed. Confirm the previous payment outcome before creating another order.</p>
                {latestPayment?.reference && verifiedFailedPaymentRef !== latestPayment.reference ? (
                  <Button className="mt-4 w-full" variant="outline" disabled={busy} onClick={() => void verifyClosedOrderPayment()}>{verifyPaymentMutation.isPending ? "Checking previous payment…" : "Verify previous payment"}</Button>
                ) : (
                  <Button className="mt-4 w-full" variant="outline" disabled={busy} onClick={() => void createOrder(true)}>Create a new order</Button>
                )}
              </>
            ) : (
              <Button className="mt-6 w-full" disabled={busy} onClick={() => void continueCheckout()}>
                {busy ? "Checking order…" : orderState === "free" ? "Complete free order" : orderState === "payment-pending" ? "Continue secure payment" : "Proceed to payment"}
                <ArrowRight className="size-4" />
              </Button>
            )}

            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />Payments are processed by Paystack. Payment confirmation and course entitlement are verified separately.</p>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Your session is protected by secure cookies.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
