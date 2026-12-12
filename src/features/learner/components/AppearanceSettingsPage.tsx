"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppearancePanel } from "@/components/theme/AppearanceMenu";
import { PageIntro } from "./LearnerPageStates";

export function AppearanceSettingsPage() {
  return <div className="mx-auto max-w-3xl space-y-7">
    <Link href="/settings" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Settings</Link>
    <PageIntro eyebrow="Preferences" title="Appearance." description="Choose how Pathfinder looks and how much motion the interface uses. These preferences are saved in this browser." />
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-7"><AppearancePanel /></section>
  </div>;
}
