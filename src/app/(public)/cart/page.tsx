"use client";

// src/app/cart/page.tsx
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock3,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart, useCartHasHydrated } from "@/store/cart.store";

function money(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatContentDuration(seconds?: number | null): string {
  if (!seconds) return "Self-paced course";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h${minutes > 0 ? ` ${minutes}m` : ""} of content`;
  }
  return `${minutes}m of content`;
}

function CartSkeleton() {
  return (
    <section className="page-container section-y">
      <div className="mx-auto max-w-5xl motion-safe:animate-pulse" aria-busy="true" aria-label="Loading cart">
        <div className="h-4 w-28 rounded-xs bg-secondary" />
        <div className="mt-3 h-10 w-64 rounded-xs bg-secondary" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <div className="h-32 rounded-xl bg-secondary/80" />
            <div className="h-32 rounded-xl bg-secondary/80" />
          </div>
          <div className="h-80 rounded-xl border border-border bg-card p-6">
            <div className="h-6 w-36 rounded-xs bg-secondary" />
            <div className="mt-6 space-y-3">
              <div className="h-4 w-full rounded-xs bg-secondary/70" />
              <div className="h-4 w-2/3 rounded-xs bg-secondary/70" />
            </div>
            <div className="mt-8 h-12 rounded-lg bg-secondary" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function CartPage() {
  const router = useRouter();
  const hydrated = useCartHasHydrated();
  const items = useCart((state) => state.items);
  const removeItem = useCart((state) => state.removeItem);

  const currencyTotals = items.reduce<Record<string, number>>((totals, item) => {
    totals[item.currency] = (totals[item.currency] ?? 0) + item.price * item.quantity;
    return totals;
  }, {});

  const currencies = Object.keys(currencyTotals);
  const mixedCurrencies = currencies.length > 1;
  const invalidQuantities = items.some((item) => item.quantity !== 1);
  const canCheckout = !mixedCurrencies && !invalidQuantities;

  if (!hydrated) {
    return <CartSkeleton />;
  }

  if (!items.length) {
    return (
      <section className="page-container section-y">
        <div className="mx-auto flex min-h-96 max-w-xl flex-col items-center justify-center rounded-xl border border-border/80 bg-card/50 px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-xl border border-border bg-background text-(--pf-accent) shadow-2xs">
            <ShoppingBag className="size-6" aria-hidden />
          </span>
          <h1 className="mt-6 font-display text-2xl font-semibold tracking-tight text-foreground">
            Your cart is empty
          </h1>
          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">
            Explore the course catalogue, compare access plans, and add a course when you’re ready to start learning.
          </p>
          <Link
            href="/courses"
            className="pf-cta mt-7 inline-flex items-center gap-2"
          >
            Browse courses
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-container section-y">
      <div className="mx-auto max-w-5xl">
        {/* Editorial Header */}
        <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-(--pf-accent)">
              Your selection
            </p>
            <h1 className="mt-2 font-display text-headline text-foreground">
              Shopping cart
            </h1>
            <p className="mt-1.5 text-sm tabular-nums text-muted-foreground">
              {items.length} {items.length === 1 ? "course" : "courses"} ready for checkout
            </p>
          </div>

          <Link
            href="/courses"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft
              className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden
            />
            Continue browsing
          </Link>
        </header>

        {/* Main Grid: Line Items + Sticky Order Summary */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Cart Line Items */}
          <div className="space-y-4">
            {items.map((item) => (
              <article
                key={item.pricingId}
                className="flex flex-col gap-4 rounded-xl border border-border/80 bg-card p-3.5 transition-colors hover:border-foreground/20 sm:flex-row sm:items-center sm:p-4"
              >
                {/* Concentric 16:9 Thumbnail */}
                <div className="relative aspect-16/9 w-full shrink-0 overflow-hidden rounded-lg bg-secondary sm:w-40">
                  {item.thumbnail ? (
                    <Image
                      src={item.thumbnail}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 160px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center bg-linear-to-br from-brand-50 to-secondary text-(--pf-accent) dark:from-brand-950 dark:to-background">
                      <BookOpen className="size-6 opacity-80" aria-hidden />
                    </div>
                  )}
                </div>

                {/* Details & Actions */}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold leading-snug text-foreground">
                      {item.title}
                    </h2>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock3 className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden />
                        {formatContentDuration(item.durationSeconds)}
                      </span>
                      {item.quantity !== 1 ? (
                        <span className="font-medium text-destructive tabular-nums">
                          · Quantity {item.quantity}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-3 font-display text-lg font-semibold tabular-nums text-foreground">
                      {item.price === 0 ? "Free" : money(item.price, item.currency)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.pricingId)}
                    aria-label={`Remove ${item.title} from cart`}
                    className="inline-flex h-9 w-fit shrink-0 items-center gap-1.5 rounded-lg border border-border/80 bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Sticky Order Summary Dock */}
          <aside className="lg:sticky lg:top-24">
            <div className="rounded-xl border border-border/90 bg-card p-6 shadow-xs">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Order summary
              </h2>

              <div className="mt-5 space-y-3 border-b border-border/80 pb-5 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Selected courses</span>
                  <span className="font-medium tabular-nums text-foreground">{items.length}</span>
                </div>

                {currencies.map((code) => (
                  <div key={code} className="flex items-baseline justify-between gap-4 pt-1">
                    <span className="font-medium text-foreground">
                      Estimated total {currencies.length > 1 ? `(${code})` : ""}
                    </span>
                    <span className="font-display text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                      {money(currencyTotals[code], code)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                These are cart estimates. Pathfinder recalculates the authoritative total when your order is created, before payment begins.
              </p>

                           {/* Validation Guardrails */}
              {mixedCurrencies ? (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>
                    All items in one order must use the same currency. Remove items until the cart contains a single currency.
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
                    A course can only be purchased once per order. Remove the duplicate item and add it again to reset its quantity.
                  </p>
                </div>
              ) : null}

              {/* Primary Checkout Button */}
              <Button
                type="button"
                size="lg"
                disabled={!canCheckout}
                onClick={() => router.push("/checkout")}
                className="mt-6 h-12 w-full rounded-lg text-sm font-semibold"
              >
                Continue to checkout
                <ArrowRight className="size-4" aria-hidden />
              </Button>

              {/* Institutional Disclosure */}
              <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-(--pf-accent)" aria-hidden />
                <p>
                  Course access is activated immediately after payment succeeds. Buying a standalone course does not create registered-student status.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

