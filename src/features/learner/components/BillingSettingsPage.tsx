import Link from "next/link";
import { ArrowRight, ReceiptText } from "lucide-react";
import { PageIntro } from "./LearnerPageStates";

export function BillingSettingsPage() {
  return <div className="mx-auto max-w-4xl space-y-7">
    <PageIntro eyebrow="Account" title="Billing & orders." description="Your Pathfinder purchases are linked to your account. View order totals, payment attempts and cohort seat purchases in your order history." />
    <Link href="/orders" className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-ring/50"><span className="grid size-11 place-items-center rounded-xl bg-secondary text-muted-foreground"><ReceiptText className="size-5" /></span><span className="min-w-0 flex-1"><span className="block font-semibold">View order history</span><span className="mt-1 block text-sm text-muted-foreground">Open a purchase to see payment status and transaction references.</span></span><ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></Link>
    <p className="text-xs leading-5 text-muted-foreground">Payment methods and saved cards are managed by the payment provider. Pathfinder does not expose card details in the learner workspace.</p>
  </div>;
}
