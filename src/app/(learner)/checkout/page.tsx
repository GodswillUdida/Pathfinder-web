"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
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
import { cn } from "@/lib/utils";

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
    // In-memory session still protects duplicate clicks during this mount.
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
  const createdOrder =
    createdOrderState?.fingerprint === fingerprint ? createdOrderState.order : null;

  useEffect(() => {
    if (!cartHydrated) return;
    const saved = fingerprint ? readSession(fingerprint) : null;
    sessionRef.current = saved;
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
    mutationFn: async (input: {
      items: ReturnType<typeof buildCreateOrderItems>;
      idempotencyKey: string;
    }) => {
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
        throw new Error(
          "Pathfinder returned an incomplete order. Please contact support before paying.",
        );
      }

      const nextSession = { ...session, orderId: createdOrder.id };
      sessionRef.current = nextSession;
      writeSession(nextSession);
      setCreatedOrderState({ fingerprint, order: createdOrder });
      setRestoredState({ fingerprint, session: nextSession, orderId: createdOrder.id });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The order could not be created. Please try again.",
      );
    }
  }

  async function initializePayment(currentOrder: OrderSummary) {
    setError(null);
    try {
      const payment = await initializePaymentMutation.mutateAsync(currentOrder.id);
      if (payment.requiresPayment) {
        if (!payment.paymentLink) {
          throw new Error("The payment provider did not return a checkout link.");
        }
        if (payment.reference) {
          try {
            window.sessionStorage.setItem(
              paymentOrderStorageKey(payment.reference),
              currentOrder.id,
            );
          } catch {
            // Payment can still proceed; entitlement confirmation requires a later order lookup.
          }
        }
        window.location.assign(payment.paymentLink);
        return;
      }

      router.push("/checkout/success?orderId=" + encodeURIComponent(payment.orderId));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Payment could not be initialized. Check the order before retrying.",
      );
    }
  }

  async function verifyClosedOrderPayment() {
    if (!order || !latestPayment?.reference || verifyPaymentMutation.isPending) return;
    if (latestPayment.status === "REFUNDED") {
      setError("This payment has been refunded and cannot unlock a replacement order.");
      return;
    }
    setError(null);
    try {
      const verification = await verifyPaymentMutation.mutateAsync(latestPayment.reference);
      if (verification.status === "success" && verification.success) {
        router.push("/checkout/success?orderId=" + encodeURIComponent(order.id));
        return;
      }
      if (verification.status === "pending" && !verification.success) {
        setError(
          "The previous payment is still being checked. Wait for confirmation before creating another order.",
        );
        return;
      }
      if (verification.status === "failed" && !verification.success) {
        if (latestPayment.status === "PAID" || latestPayment.status === "REFUNDED") {
          setError(
            "The verification result conflicts with the recorded payment state. No replacement order has been unlocked. Please contact support with the payment reference.",
          );
          return;
        }
        setVerifiedFailedPaymentRef(latestPayment.reference);
        setError(
          "The provider confirmed that the previous payment failed. You can now create a new order; keep the previous reference if you need support.",
        );
        return;
      }
      setError(
        "We couldn't confirm the previous payment outcome. No new order has been created. Please retry verification or contact support.",
      );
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
      setError(
        "This order is no longer payable. Verify any previous payment before creating another order.",
      );
      return;
    }

    if (latestPayment) {
      if (latestPayment.status === "REFUNDED") {
        setError("This payment has been refunded and cannot be used to start another payment attempt.");
        return;
      }
      try {
        const verification = await verifyPaymentMutation.mutateAsync(latestPayment.reference);
        if (verification.status === "success" && verification.success) {
          router.push("/checkout/success?orderId=" + encodeURIComponent(order.id));
          return;
        }
        if (verification.status === "pending" && !verification.success) {
          setError(
            "The previous payment is still being checked. Wait for confirmation before retrying.",
          );
          return;
        }
        if (verification.status !== "failed" || verification.success) {
          setError(
            "We couldn't confirm the previous payment outcome. No new payment has been started. Please retry verification or contact support.",
          );
          return;
        }
        if (latestPayment.status === "PAID") {
          setError(
            "The verification result conflicts with the recorded payment state. No new payment has been started. Please contact support with the payment reference.",
          );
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
    (latest, payment) =>
      !latest || Date.parse(payment.createdAt) > Date.parse(latest.createdAt) ? payment : latest,
    undefined,
  );
  const busy =
    createOrderMutation.isPending ||
    initializePaymentMutation.isPending ||
    verifyPaymentMutation.isPending ||
    orderQuery.isFetching;

  if (!cartHydrated || !authHydrated || !sessionLoaded || (restoredOrderId && orderQuery.isPending)) {
    return (
      <section className="page-container section-y">
        <div className="mx-auto max-w-4xl motion-safe:animate-pulse" aria-busy="true" role="status" aria-label="Loading checkout">
          <div className="h-4 w-28 rounded-xs bg-secondary" />
          <div className="mt-4 h-10 w-64 rounded-xs bg-secondary" />
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="h-64 rounded-lg border border-border/60 bg-muted/30" />
            <div className="h-80 rounded-lg border border-border/60 bg-muted/30" />
          </div>
        </div>
      </section>
    );
  }

  if (restoredOrderId && orderQuery.isError && !createdOrder) {
    return (
      <section className="page-container section-y">
        <div className="mx-auto max-w-xl rounded-lg border border-border/80 bg-card p-8 text-center sm:p-10">
          <span className="mx-auto grid size-12 place-items-center rounded-lg border border-border/80 bg-background text-primary">
            <RefreshCw className="size-5" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-title font-semibold text-foreground">
            We couldn’t restore your order
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            Your previous checkout may still be active. Retry loading it before creating another order or attempting payment.
          </p>
          <Button
            size="lg"
            className="mt-6 h-11 rounded-md px-6 text-sm font-semibold"
            onClick={() => void orderQuery.refetch()}
            disabled={orderQuery.isFetching}
          >
            {orderQuery.isFetching ? (
              <>
                <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                Checking order…
              </>
            ) : (
              "Retry order lookup"
            )}
          </Button>
          <p className="mt-5">
            <Link href="/cart" className="text-sm font-medium text-primary hover:underline">
              Return to cart
            </Link>
          </p>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="page-container section-y">
        <div className="mx-auto max-w-md rounded-lg border border-border/80 bg-card p-8 text-center sm:p-10">
          {/* Sign-in panel */}

          <span className="relative mx-auto grid size-12 place-items-center rounded-lg border border-border/80 bg-background text-primary shadow-2xs">
            <LockKeyhole className="size-5" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-title font-semibold text-foreground">
            Sign in to continue
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            Your cart is saved in this browser. Sign in to create an order. Course access becomes available after successful order fulfilment.
          </p>
          <Link
            href="/login?next=%2Fcheckout"
            className="pf-cta mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md text-sm font-semibold"
          >
            Sign in to checkout
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <p className="mt-5 text-xs text-muted-foreground">
            New to Accountant Pathfinder?{" "}
            <Link
              href="/register?next=%2Fcheckout"
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section className="page-container section-y">
        <div className="mx-auto max-w-xl rounded-lg border border-border/80 bg-card p-10 text-center">
          <h1 className="font-display text-title font-semibold text-foreground">
            Nothing to checkout
          </h1>
          <p className="mt-2.5 text-sm text-muted-foreground">Add a course to your cart first.</p>
          <Link
            href="/courses"
            className="pf-cta mt-6 inline-flex h-11 items-center justify-center rounded-md px-6 text-sm font-semibold"
          >
            Browse courses
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden page-container section-y">
      {/* Checkout */}

      <div className="relative mx-auto max-w-5xl">
        {/* Top Navigation */}
        <Link
          href="/cart"
          className="group inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft
            className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5"
            aria-hidden
          />
          Back to cart
        </Link>

        {/* Checkout header and progress */}
        <header className="mt-6 flex flex-col justify-between gap-5 border-b border-border/80 pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary">
              Secure checkout
            </p>
            <h1 className="mt-1.5 font-display text-headline text-foreground">
              Review &amp; pay
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Signed in as{" "}
              <span className="font-medium text-foreground">
                {user?.email ?? "your Pathfinder account"}
              </span>
            </p>
          </div>

          {/* Checkout progress */}
          <div
            role="group"
            aria-label="Checkout progress"
            className="inline-flex w-fit items-center gap-1 rounded-lg border border-border/80 bg-card p-1 text-xs"
          >
            <span
              aria-current={!order ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors",
                !order ? "bg-foreground text-background" : "text-muted-foreground",
              )}
            >
              {order ? (
                <CheckCircle2 className="size-3.5" aria-hidden />
              ) : (
                <BookOpen className="size-3.5" aria-hidden />
              )}
              1. Review order
            </span>
            <span
              aria-current={order ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors",
                order ? "bg-foreground text-background" : "text-muted-foreground",
              )}
            >
              <CreditCard className="size-3.5" aria-hidden />
              2. Paystack payment
            </span>
          </div>
        </header>

        {/* Checkout details and payment */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Left Column: Selected courses */}
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-border/80 bg-card">

              <div className="flex items-center justify-between border-b border-border/70 px-5 py-3.5 text-xs">
                <span className="font-semibold text-foreground">
                  Selected courses ({items.length})
                </span>
                <span className="font-medium text-muted-foreground">
                  {order ? "Order locked" : "Awaiting confirmation"}
                </span>
              </div>

              <ul className="divide-y divide-border/70">
                {items.map((item) => (
                  <li
                    key={item.pricingId}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border/80 bg-background text-primary">
                        <BookOpen className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Course
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-md border border-border/70 bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      {order ? "In order" : "Awaiting order"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Server pricing assurance */}
            <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <p>
                Pathfinder verifies live course pricing on the server before redirecting you to
                Paystack, ensuring you are never charged an outdated rate.
              </p>
            </div>
          </div>

          {/* Right Column: Payment summary */}
          <aside className="lg:sticky lg:top-24">
            <div className="rounded-lg border border-border/90 bg-card p-6">
              {/* Payment summary */}

              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Payment summary
                </h2>
                {order ? (
                  <span className="rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary">
                    {order.status.toLowerCase().replace("_", " ")}
                  </span>
                ) : null}
              </div>

              {order ? (
                <div className="mt-5 rounded-md border border-border/80 bg-muted/30 p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Server-verified total</span>
                    <span className="font-medium text-foreground">{order.currency}</span>
                  </div>
                  <p className="mt-2 font-display text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                    {money(order.totalAmount, order.currency)}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Calculated from current published fees.
                  </p>
                </div>
              ) : (
                <div className="mt-5 rounded-md border border-border/80 bg-muted/30 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Authoritative total calculated next
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Click below to generate your order and review the exact amount before Paystack opens.
                  </p>
                </div>
              )}

              {/* Validation & API Errors */}
              {mixedCurrencies ? (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>
                    This order contains multiple currencies. Return to your cart and separate them before checkout.
                  </p>
                </div>
              ) : null}

              {invalidQuantities ? (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>
                    A course can only be purchased once per order. Remove the affected item from your cart and add it again.
                  </p>
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>{error}</p>
                </div>
              ) : null}

              {/* State-Driven Primary Actions */}
              {!order ? (
                <Button
                  size="lg"
                  className="mt-6 h-12 w-full rounded-md text-sm font-semibold"
                  disabled={busy || mixedCurrencies || invalidQuantities}
                  onClick={() => void createOrder()}
                >
                  {createOrderMutation.isPending ? (
                    <>
                      <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                      Creating order…
                    </>
                  ) : (
                    <>
                      Create order &amp; review total
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </Button>
              ) : orderState === "paid" ? (
                <Button
                  size="lg"
                  className="mt-6 h-12 w-full rounded-md text-sm font-semibold"
                  onClick={() =>
                    router.push("/checkout/success?orderId=" + encodeURIComponent(order.id))
                  }
                >
                  View order confirmation
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              ) : orderState === "refunded" ? (
                <p className="mt-5 rounded-lg border border-border/80 bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  This order has been refunded and cannot be paid again.
                </p>
              ) : orderState === "expired" || orderState === "failed" ? (
                <div className="mt-5 space-y-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {orderState === "expired"
                      ? "This order has expired. Verify any payment attempt before creating another order."
                      : "This order is closed. Confirm the previous payment outcome before creating another order."}
                  </p>
                  {latestPayment?.reference &&
                  verifiedFailedPaymentRef !== latestPayment.reference ? (
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-11 w-full rounded-md bg-background "
                      disabled={busy}
                      onClick={() => void verifyClosedOrderPayment()}
                    >
                      {verifyPaymentMutation.isPending ? (
                        <>
                          <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                          Checking previous payment…
                        </>
                      ) : (
                        "Verify previous payment"
                      )}
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-11 w-full rounded-md bg-background "
                      disabled={busy}
                      onClick={() => void createOrder(true)}
                    >
                      Create a new order
                    </Button>
                  )}
                </div>
              ) : (
                <Button
                  size="lg"
                  className="mt-6 h-12 w-full rounded-md text-sm font-semibold "
                  disabled={busy}
                  onClick={() => void continueCheckout()}
                >
                  {busy ? (
                    <>
                      <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                      Preparing payment…
                    </>
                  ) : orderState === "payment-pending" ? (
                    <>
                      Continue secure payment
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  ) : (
                    <>
                      Proceed to Paystack
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </Button>
              )}

              {/* Payment and security information */}
              <div className="mt-6 space-y-2.5 border-t border-border/70 pt-5 text-xs leading-relaxed text-muted-foreground">
                <p className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  <span>
                    Payments are processed by Paystack. Payment confirmation and course entitlement are verified separately.
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <LockKeyhole className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden />
                  <span>Your session is protected by secure cookies.</span>
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
