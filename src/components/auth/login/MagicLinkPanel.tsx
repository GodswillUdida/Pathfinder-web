// src/components/auth/MagicLinkPanel.tsx
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { Input } from "@/components/ui cpoy 1/input";
import { Label } from "@/components/ui cpoy 1/label";
import { apiClient } from "@/lib/api/client";
import { notify } from "@/lib/notify";

const RESEND_SECONDS = 30;

/**
 * Passwordless "email me a sign-in link".
 * Backend contract (to build): POST /auth/magic-link { email, next }
 * Always answer 200 with a neutral message so the endpoint can't be used to
 * discover which emails have accounts.
 */
export function MagicLinkPanel({
  email,
  onEmailChange,
  next,
}: {
  email: string;
  onEmailChange: (v: string) => void;
  next: string | null;
}) {
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const value = email.trim();
    if (!value || pending || cooldown > 0) return;
    setPending(true);
    try {
      await apiClient.post("/auth/magic-link", { email: value, next: next ?? undefined });
      setSentTo(value);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      notify.fromError(err, { title: "Couldn't send the link", retry: () => void send() });
    } finally {
      setPending(false);
    }
  };

  if (sentTo) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 text-center" aria-live="polite">
        <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-success/15 text-success">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <h2 className="font-display text-lg font-semibold text-foreground">Check your inbox</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          If an account exists for <strong className="text-foreground">{sentTo}</strong>, a sign-in
          link is on its way. It expires shortly and works once.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" disabled={cooldown > 0} onClick={() => void send()} className="rounded-full">
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend link"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setSentTo(null)} className="rounded-full">
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="magic-email" className="mb-1.5 block text-[13px] font-semibold text-foreground">
          Email address
        </Label>
        <Input
          id="magic-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@example.com"
          className="h-12 rounded-xl border-border bg-background px-3.5 text-base shadow-none md:text-sm"
        />
      </div>
      <Button type="submit" size="lg" disabled={pending || !email.trim()} className="h-12 w-full rounded-full text-sm font-semibold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden /> Sending…
          </>
        ) : (
          <>
            Email me a sign-in link <ArrowRight className="size-4" aria-hidden />
          </>
        )}
      </Button>
    </form>
  );
}