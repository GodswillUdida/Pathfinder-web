"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, ShoppingBag, Trash2 } from "lucide-react";
import { useCart, useCartHasHydrated } from "@/store/cart.store";

function money(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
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

  if (!hydrated) return <section className="page-container section-y"><div className="mx-auto max-w-4xl animate-pulse"><div className="h-9 w-48 rounded bg-secondary" /><div className="mt-8 h-32 rounded-xl bg-secondary" /></div></section>;

  if (!items.length) {
    return <section className="page-container section-y"><div className="mx-auto max-w-xl py-16 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-muted-foreground"><ShoppingBag className="size-6" /></span><h1 className="mt-6 font-display text-title font-semibold">Your cart is empty</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Explore the course catalogue and add a course when you’re ready to start learning.</p><Link href="/courses" className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80">Browse courses <ArrowRight className="size-4" /></Link></div></section>;
  }

  return (
    <section className="page-container section-y">
      <div className="mx-auto max-w-5xl">
        <p className="pf-eyebrow">Your selection</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-6"><div><h1 className="font-display text-display font-semibold tracking-tight">Shopping cart</h1><p className="mt-2 text-sm text-muted-foreground">{items.length} {items.length === 1 ? "course" : "courses"} selected</p></div><Link href="/courses" className="text-sm font-semibold text-primary hover:underline">Continue browsing</Link></div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="divide-y divide-border border-y border-border">
            {items.map((item) => <article key={item.pricingId} className="flex gap-4 py-5"><div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-secondary sm:size-28">{item.thumbnail ? <Image src={item.thumbnail} alt="" fill sizes="112px" unoptimized className="object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground"><BookOpen className="size-7" /></div>}</div><div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center"><div className="min-w-0"><h2 className="font-display text-base font-semibold">{item.title}</h2><p className="mt-1 text-xs text-muted-foreground">{item.durationSeconds ? Math.round(item.durationSeconds / 60) + " minutes of content" : "Self-paced course"}{item.quantity !== 1 ? " · Quantity " + item.quantity : ""}</p><p className="mt-3 text-sm font-semibold">{money(item.price, item.currency)}</p></div><button type="button" onClick={() => removeItem(item.pricingId)} className="inline-flex w-fit items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"><Trash2 className="size-4" /> Remove</button></div></article>)}
          </div>
          <aside className="h-fit border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">Order summary</h2>
            <div className="mt-5 space-y-3 text-sm">{currencies.map((code) => <div key={code} className="flex items-center justify-between gap-4"><span className="text-muted-foreground">Estimated subtotal ({code})</span><span className="font-semibold tabular-nums">{money(currencyTotals[code], code)}</span></div>)}<div className="flex items-center justify-between border-t border-border pt-4"><span className="font-semibold">Items</span><span className="font-semibold">{items.length}</span></div></div><p className="mt-3 text-xs leading-5 text-muted-foreground">These are cart estimates. Pathfinder recalculates the authoritative total when your order is created, before payment begins.</p>
            {mixedCurrencies ? <p className="mt-5 text-xs leading-5 text-destructive">All items in one order must use the same currency. Remove items until the cart contains a single currency.</p> : null}
            {invalidQuantities ? <p className="mt-3 text-xs leading-5 text-destructive">A course can only be purchased once per order. Remove this item and add it again to reset its quantity.</p> : null}
            <button type="button" disabled={mixedCurrencies || invalidQuantities} onClick={() => router.push("/checkout")} className="mt-6 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80 disabled:pointer-events-none disabled:opacity-50">Continue to checkout <ArrowRight className="size-4" /></button>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">Course access is granted only after the order is successfully fulfilled. Course purchase does not create registered-student status.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
