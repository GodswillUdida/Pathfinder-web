"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, CreditCard, LockKeyhole, Palette, UserRound } from "lucide-react";
import { PageIntro } from "./LearnerPageStates";

const links = [
  { href: "/settings/appearance", title: "Appearance", description: "Theme, accent colour and motion preferences.", icon: Palette },
  { href: "/settings/security", title: "Security", description: "Review active sessions and protect your account.", icon: LockKeyhole },
  { href: "/settings/billing", title: "Billing & orders", description: "Review purchases and payment records.", icon: CreditCard },
];

export function SettingsOverview() {
  const { user } = useAuth();
  return <div className="mx-auto max-w-5xl space-y-7">
    <PageIntro eyebrow="Account" title="Settings." description="Manage your Pathfinder account and learner workspace preferences." />
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-secondary text-muted-foreground"><UserRound className="size-5" /></span><div><h2 className="font-display text-lg font-semibold">Account profile</h2><p className="text-xs text-muted-foreground">Identity currently linked to this session.</p></div></div>
      <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <div><dt className="text-xs font-medium text-muted-foreground">Full name</dt><dd className="mt-1 font-medium">{user?.name || "Not provided"}</dd></div>
        <div><dt className="text-xs font-medium text-muted-foreground">Email address</dt><dd className="mt-1 flex flex-wrap items-center gap-2 font-medium">{user?.email}<span className={user?.emailVerified ? "rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success" : "rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning-foreground"}>{user?.emailVerified ? "Verified" : "Unverified"}</span></dd></div>
        <div><dt className="text-xs font-medium text-muted-foreground">Account role</dt><dd className="mt-1 font-medium capitalize">{user?.role || "Student"}</dd></div>
        <div><dt className="text-xs font-medium text-muted-foreground">Student status</dt><dd className="mt-1 font-medium">{user?.studentProfile?.status ?? "Public learner account"}</dd></div>
      </dl>
      <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">Profile editing is not exposed by the current account API. Contact Pathfinder support for corrections rather than changing identity data locally.</p>
    </section>
    <section className="divide-y divide-border border-y border-border">
      {links.map(({ href, title, description, icon: Icon }) => <Link key={href} href={href} className="group flex items-center gap-4 py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><Icon className="size-5" /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="mt-1 block text-sm text-muted-foreground">{description}</span></span><ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></Link>)}
    </section>
  </div>;
}
